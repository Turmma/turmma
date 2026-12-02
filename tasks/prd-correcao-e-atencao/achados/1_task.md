# Achados das revisões — `tasks/prd-correcao-e-atencao/1_task.md`

Escrito pelo hook `tools/processo/revisoes.ts`. O resumo de cada rodada está em `indice.md`, nesta pasta. Não edite à mão.

## test-engineer · 1ª rodada · SEM VEREDITO · 2026-12-01 15:02:00 · `tasks/prd-correcao-e-atencao/1_task.md`

**Veredito: AJUSTES.** Há três problemas de ordem entre tarefas, um caso que só passa se a regra estiver errada, cinco cenários do `cenarios.md` sem tarefa e várias linhas sem o dado que distingue. Não editei nada.

Todos os arquivos citados existem, e todos os casos citados pelo nome também (`correcao.int.test.ts › aprovar o lote…`, `› dois cliques…`, `› destaque pelo histórico…`, `› a atividade sem lote…`, `› aluno transferido`, `› nada chega ao aluno…`, `› desempenho da turma › a professora lê…`, `› rastro`; `segunda-chamada.int.test.ts:415` e `:425`; `sala-rate-limits › L4, em paralelo`; `professor-aprovar.spec.ts`; `aluno-atividade.spec.ts`; `paginaNaoRola`; `VOCABULARIO_DE_NOTA`; `consultasDosItens`; `EXPLICACAO_DE_TESTE`). As linhas citadas batem, com folga de até 7 (`conferencia.ts:58` cai no corpo de `exigirAdaptacaoFiel`, que começa em `:51`).

## Cenários do `cenarios.md` sem tarefa ou com tarefa a mais

- **§2, linha 67 (professor de B em `GET …/contestacoes`):** nenhuma tarefa cobre. A rota nasce na 8.0, e a linha "quem está de fora" da 8.0 só testa a recusa.
- **§2, linhas 72 e 73 (vínculo encerrado e outra disciplina, "nas rotas de professor"):** na 8.0 só vale para `recusar`. `GET …/contestacoes` ficou sem tarefa.
- **§2, linha 77 ("aluno nas rotas de professor, por HTTP"):** nenhuma tarefa cobre. Falta na 6.0 (`gabarito`) e na 8.0 (`contestacoes`, `recusar`).
- **§1, linha 59 ("o expurgo do trabalho do aluno também"):** a 1.0 só testa a eliminação, e o "Como testar" não cita `ciclo-de-vida.int.test.ts`.
- **§1, linha 33 (rejeitar o recorrigido):** está na 4.0 (linha "rejeitado") e de novo na 5.0 (linha "rejeitar o recorrigido"), com o mesmo comportamento.
- **`loteApresentadoSchema` recusa acertos por aluno:** está na 1.0 (contratos) e na 5.0 (unidade), com o mesmo comportamento. Deve ficar numa só.

## Por tarefa

**1.0**
- A linha "eliminação" não traz o expurgo (ver acima).
- A coluna "O que distingue" está vazia em "matriz", "eliminação" e "classificação". Na classificação faz falta: o gabarito corrigido precisa sobreviver à eliminação do professor **e** guardar só o id dele.

**2.0**
- O "Como testar" diz para semear como "os casos de `correcao.int.test.ts` que semeiam lote rejeitado". Esse arquivo rejeita pela rota (`rotas.rejeitar`, `:337`, `:399`, `:476`), não por SQL. O precedente de `insert` em `entrega` com estado é `apps/api/test/arquivo-do-titular.int.test.ts:395` ou `apps/api/test/atividade.fixture.ts:94`.

**3.0**
- O texto de `docs/interface.md` 1.4 e 1.9 aparece também na 10.4 ("a Parte A de 1.4 e 1.9"). É preciso dizer o que cada uma muda.

**4.0**
- **Ordem, linha "rejeitado":** "depois de reaprovar, falso" exige aprovar o recorrigido, e isso é a 5.0. Sem a 5.0, o segundo aprovado da mesma aplicação dá 23505 pelo índice parcial. Essa parte vai para a 5.0, e a linha duplicada sai de uma das duas.
- **Ordem, linha "histórico":** um dos quatro casos tem "o lote de outra aplicação substituído (e o substituto aprovado)". A 4.5 só manda semear `gabarito_corrigido` por SQL. É preciso dizer que `substituida` e o substituto `aprovada` também vêm por SQL.
- **Isolamento:** `packages/core/src/atividade/gabarito.repository.ts` nasce aqui sem teste de isolamento (regra 10, item 5). Falta a linha "ids da B, com escola e ano trocados, cada um".
- **"pendente desatualizado", coluna vazia:** falta um aluno cujo acerto muda com o gabarito novo e a coluna `gabarito` conferida. Sem isso, "recalcular sem trocar o `gabarito`" passa.
- **"papel com 2 versões":** falta a parte "passa pelo gatilho `encerrar_papel`" do cenário.
- **"aprovado desatualizado":** o cenário fala de `meu-diagnostico`, desempenho e memória do Tutor. A linha só traz `meu-diagnostico`. Ou entra o desempenho sem o pendente, ou a linha diz por que basta.
- **"rejeitado", coluna vazia:** o que distingue é o artefato ainda em B com o lote em C. Falta também "na lista" e "`encerrar` cria outro recorrigido".
- **Coluna vazia em "suspensa, depois retomada" e "sem ano em curso no `encerrar`".**

**5.0**
- Recebe da 4.0 o "depois de reaprovar, `gabaritoDesatualizado` falso".
- A linha de unidade do `loteApresentadoSchema` está duplicada com a 1.0.
- Coluna vazia em "rejeitar", "runbook" e "log".

**6.0**
- **Erro na linha "B → C → D; C de novo":** com o efetivo em D, corrigir para C **não** é `GABARITO_JA_E_ESTE`, é uma correção válida. Do jeito que está, o teste passa com a mutação "efetivo pelo primeiro registro" e falha com o código certo. O correto é "D de novo".
- **Ordem, "Recusar × corrigir a questão" (§3):** a rota de recusa é da 8.0. Ou a trava da recusa é simulada por SQL numa transação à parte (`select … for update` na contestação e `update` para `recusada`), e isso vai escrito na tarefa, ou o cenário passa para a 8.0.
- **"as corridas da §3" é uma linha só para quatro cenários.** Cada um precisa da sua linha com o resultado: clique duplo dá uma linha e um `GABARITO_JA_E_ESTE`; questões diferentes dão as duas no `gabarito` e duas linhas; correção × encerrar nunca deixa lote no gabarito antigo sem substituto; recusar × corrigir deixa a recusada intacta.
- **"adaptada e segunda chamada", coluna vazia:** falta corrigir **pelo `:id` da adaptada** e conferir que o lote da aplicação do original e o da segunda chamada foram recorrigidos. Sem isso, "listar só as aplicações do artefato do `:id`" passa.
- **"7A e 7B…":** "a resposta por aplicação" não distingue nada. É preciso conferir no banco que o lote da 7B virou pendente com `substitui_id`.
- **"`sem_lote`, `esperando_a_funcao`…":** com a função suspensa, falta conferir que o `gabarito_corrigido` foi gravado e que as abertas da alternativa nova foram aceitas. Sem isso, a mutação "conferir a suspensão antes de gravar" passa. No `:id` sem lote, faltam os dois casos (aberta e encerrada sem tentativa).
- **Sem linha na tabela, só no parágrafo:** sem ano em curso (`gabarito`, `correcao`); repository de gabarito e de aplicações do artefato, com escola e ano trocados; vínculo encerrado e outra disciplina.
- **"auditoria", coluna vazia:** com uma recusada e uma aberta de outra alternativa presentes, a lista de aceitas só traz as aceitas. A linha "aceitar por alternativa" também não confere o `gabarito_corrigido_id`.
- **"a medida":** só registrar no documento, sem asserção de tempo. Ninguém deve rodar isso com a máquina carregada.

**7.0**
- **"a alternativa do gabarito, a 5, chave a mais", coluna vazia:** falta um lote com gabarito diferente do artefato. Marcar a alternativa do **lote** dá `ENTRADA_INVALIDA`, e a do artefato passa.
- **"já corrigida de B para C":** para provar "o último `gabarito_corrigido`", são precisos dois registros na questão.
- **"contesta a 3 marcando C":** a segunda tentativa deveria marcar outra alternativa, conferindo que a linha continua em C. Isso pega o upsert também pelo dado, não só pelo status.

**8.0**
- Faltam os gaps da §2 listados acima: B, vínculo encerrado e outra disciplina em `GET …/contestacoes`, e o aluno nas rotas de professor.
- **"recusar a aceita ou a recusada":** é preciso conferir que a justificativa original da recusada ficou igual. Sem isso, "sem `where estado = 'aberta'`" passa no caso da recusada.
- **Sem linha na tabela, só no parágrafo:** repository.
- Coluna vazia em "auditoria e log" e "coordenação e sem ano". O "Como testar" não cita a guarda `guardas/log-sem-conteudo-montado` do cenário.

**9.0**
- **Ordem, linha "reaprovado":** exige o recorrigido aprovado, que é a 5.0. Mas a 9.0 depende só da 4.0 e corre em paralelo com a 5.0. Ou passa a depender da 5.0, ou semeia por SQL o anterior `substituida` e o novo `aprovada` com `gabarito` C, e diz isso no "Como testar".
- **"isolamento do artefato":** falta o que distingue. O artefato da B precisa ter correção, e a leitura das correções no artefato de A não pode trazê-la.
- Coluna vazia em `GET /v1/artefatos/:id`, `ConteudoDoArtefato` e na tela do aluno.

**10.0**
- O rótulo "Substituída" (10.3) é pedido também à 1.0 (1.4) e, no `tasks.md`, à 2.0 (2.3). A 2.0 diz que é da 1.0. Uma tarefa só.
- "Parte A de 1.4 e 1.9": ver a 3.0.

**11.0**
- A 12.0 manda para a 11.0 os e2e "estados da tela do aluno (o foco depois de enviar)" e "360 px". A tabela da 11.0 não os tem: falta a linha do aluno.
- **"Aceitar", coluna vazia:** com duas abertas de alternativas diferentes, o diálogo abre com a do aluno clicado.

**12.0**
- Os dois e2e "(na 11.0)" não têm onde cair (ver a 11.0).

**13.0**
- Sem observação.
[… 7 linhas cortadas]

## tenancy-guardian · 1ª rodada · APROVADO · 2026-12-01 19:49:07 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas:
- `gabarito_corrigido` (`packages/core/drizzle/0073_gabarito_corrigido.sql:13-27`, `.../packages/core/src/db/schema/gabarito-corrigido.ts`). Tem `escola_id` e `ano_letivo_id`, e o id é UUID v7. O artefato entra por FK composta (escola, ano, artefato). Quem corrige passa pelo gatilho `exigir_equipe_da_escola`, que só aceita alguém da equipe da escola. O índice começa pela escola. A tabela está em `tools/guardas/tabelas-do-nucleo.mjs`.
- `contestacao_de_questao` (`0073:29-51`, `.../schema/contestacao-de-questao.ts`). Tem `escola_id` e `ano_letivo_id`, e o id é UUID v7. A tentativa entra por FK composta (escola, ano, aplicação, aluno) com cascade, e o `gabarito_corrigido_id` por FK composta (escola, ano, id). Quem decide passa pelo gatilho da equipe da escola. Os dois índices começam pela escola.
- `entrega`, alterada (`0073:66-79`, `.../schema/entrega.ts:67-112`). O `substitui_id` entra por FK composta (escola, substitui, aplicação). O check `entrega_alvo_do_tipo` garante que o lote sempre tem `atividade_aplicada_id`, então a FK nunca é pulada por `MATCH SIMPLE`. Os índices parciais começam pela escola.
- `atividade_aplicada`: índice novo `(escola_id, artefato_id)`.

Queries verificadas:
- `LEITURAS_DO_ARQUIVO.contestacao_de_questao` e `.gabarito_corrigido` (`.../packages/core/src/titular/leitura-do-titular.ts:368-393`). As duas filtram por `t.escola_id = ${escolaId}` e pelo titular, recebidos como parâmetro. O caso genérico em `leitura-do-titular.test.ts:24` cobre as duas.
- `correcao` no arquivo do titular (`leitura-do-titular.ts:414-426`). O join continua `e.escola_id = t.escola_id`. Agora cada estado é nomeado e não há `else`.
- `SemanaRepository` (`.../packages/core/src/semana/semana.repository.ts:272-273`). A mudança só filtra em memória o estado `substituida`. O escopo da consulta continua o mesmo.
- Matriz (`.../packages/shared/src/permissao/matriz.ts`). `gabarito` e `contestacao` ficam `nunca` para rede, coordenação e aluno, e `turma_vinculada` para o professor. `contestar` fica só `proprio` para o aluno. A camada de rede não alcança nada individual.
- Contratos novos (`.../packages/shared/src/atividade/gabarito.ts`, `contestacao.ts`). Nenhum corpo de requisição recebe `escolaId`. `corrigirGabaritoRequestSchema` é estrito e tem só questão e alternativa.
- `@Unscoped()`: não aparece.

Teste de isolamento: presente e efetivo.
- Banco, em `.../packages/core/src/db/schema/correcao-e-atencao.int.test.ts`:
  - `:315-324` e `:410-421`: quem corrige e quem decide sendo de outra escola dá 23503.
  - `:326-332`: artefato da escola B recusado.
  - `:399-408`: gabarito corrigido da escola B recusado.
  - `:287-297`: `substitui_id` de outra escola recusado.
- Expurgo (`.../apps/worker/test/expurgo-da-escola.int.test.ts`): a escola B não perde nada. O caso quebraria se o expurgo não filtrasse pela escola.
- Esta tarefa não cria endpoint nem repository de leitura novo, então não há teste por API a cobrar aqui.

Bloqueantes: nenhum.

Recomendações:
1. Em `correcao-e-atencao.int.test.ts:295` (`substitui_id` de outra escola) e `:330` (artefato da escola B), o caso "de outra escola" não isola a coluna `escola_id` da FK. Sem ela, a recusa viria do mesmo jeito: no primeiro, pela `atividade_aplicada_id` diferente; no segundo, pelo `ano_letivo_id` diferente. O caso documenta, mas não prova, a coluna de escola. Para provar, use no lado B o mesmo valor de ano ou de aplicação que o lado A, ou registre que a garantia vem da unicidade do UUID.
2. Para as tarefas que implementam `GET/POST /v1/atividades-aplicadas/:id/gabarito`: o contrato (`gabarito.ts:24-25`, `:64-65`) atravessa as aplicações do artefato "em qualquer turma da escola" e devolve `abertasDeOutrasTurmas`. O repository dessas tarefas precisa tirar a escola do contexto e achar as aplicações pelo índice `(escola_id, artefato_id)`. Elas também precisam de um caso por API em que o id da aplicação seja da escola B e a resposta seja 404, igual ao do id inexistente.
3. O arquivo do titular não tem caso de integração com uma contestação semeada na escola B. Hoje só a forma da consulta (teste unitário da linha 24) prova o filtro por escola.

## frontend-reviewer · 1ª rodada · AJUSTES NECESSÁRIOS · 2026-12-01 19:49:10 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: AJUSTES NECESSÁRIOS

Tela vista: sim (11 fotos lidas: `/professor/criados` e `/coordenacao/governanca`, cada uma no computador e no celular, cheia e vazia). Nenhuma tela rola a 1366 × 768. A barra inferior que aparece no meio das fotos longas do celular vem da captura de página inteira, com a barra fixa. Não é defeito.

Estados: ok nas telas fotografadas. As duas já existiam e a tarefa só as tocou nos mapas de rótulo. O vazio da professora convida ("Nada gerado ainda", com o botão "Ir para Ferramentas") e leva a marca "IA". O vazio da coordenação diz o próximo passo ("A IA ainda não gerou nada nesta escola…", "Nenhuma função trabalhou neste mês"). Carregando e erro não aparecem na vitrine e esta tarefa não os alterou, então não os reauditei.

Acessibilidade: sem regressão. O filtro de estado da Governança continua um `SegmentedControl` com rótulo visível. O estado `substituida` não aparece na foto, porque nada o grava ainda.

Chromebook fraco: não se aplica. A tarefa não mexe em lista, upload nem peso de tela.

Celular: sem rolagem horizontal a 360 px. O texto longo fica reticulado de forma legível ("Estequiometria: versão…"), e o título completo continua acessível ao abrir o item. Os botões de ação medem pelo menos 44 px. O filtro em duas colunas no celular não esconde nem embaralha nada.

Ação oficial protegida: sim. A tarefa não cria ação oficial na web, só rótulos. Quanto a nota e IA (regra 70), a matriz nega à coordenação e à rede as ações de corrigir e recusar, e nada grava `Nota`.

Bloqueantes:
1. `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:44-50`, `aprovacaoDoItem`.
   - **O erro:** a tarefa adicionou `substituida` a `ESTADOS_DE_ENTREGA`, mas a função só trata `pendente` e `aprovada`. Todo o resto cai no ramo de rejeição. Um lote `substituida` (que, pelo `techspec.md` §7c, foi aprovado por uma pessoa) apareceria na lista da Governança, com o filtro "Todos", como "Um professor rejeitou · data". Ou seja, a coordenação leria uma decisão oficial que não aconteceu. A aprovação com autor e data é o que a regra 70 itens 3 e 6 pedem que a auditoria diga certo.
   - **Por que é desta tarefa:** o `2_task.md:75` empurra o rótulo na web para a 1.0 ("o rótulo na web (1.0)"). O `2_task.md` só cuida das contagens, então ninguém mais corrige isso. A 1.0 também promete na tabela de testes que o selo de `substituida` diz "Substituída", e hoje a Governança não diz.
   - **Correção exigida:** tratar `substituida` explicitamente em `aprovacaoDoItem`. A saída mínima é mapeá-la para o ramo `aprovada`, com `decididaEm`, porque a pessoa aprovou e continua contando como aprovada na governança. Isso evita um rótulo falso na lista da coordenação, mas deixa o selo igual ao de "Aprovado". Se a coordenação precisar distinguir os dois, é preciso um selo próprio ("Substituída"), que exige estender o tipo `Aprovacao`. Em qualquer dos dois caminhos, acrescentar em `textos-da-governanca.test.ts` um caso com `estado: 'substituida'` e `decididaEm` preenchido, que prove que o texto não contém "rejeitou". Sem esse caso, a lacuna volta.

Recomendações:
- `textos-da-governanca.ts:78-84` e `Governanca.tsx:102`: `estadoDoEndereco` agora aceita `?estado=substituida` e `VAZIO_DO_FILTRO` ganhou uma entrada para ele. `OPCOES_DO_ESTADO` não oferece essa opção, então um endereço com esse valor deixa o `SegmentedControl` sem opção marcada. Ou o `estadoDoEndereco` ignora `substituida` por enquanto, ou a 2.0 decide se ela entra no filtro.
- `VAZIO_DO_FILTRO.substituida` fica sem alcance na tela enquanto o filtro não a oferece. Registrar isso na 2.0 evita código morto esquecido.
- `criados.ts`: o filtro dos criados filtra bem e `FAMILIA_DA_ENTREGA.substituida = 'info'` é coerente com a tarefa. O selo não foi visto em foto, porque nada grava `substituida`, e a revisão fica para a validação, quando a 5.0 gravar.

Arquivos principais: `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`, `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts`, `apps/web/src/areas/professor/artefatos/criados.ts`.

## privacy-guardian · 1ª rodada · APROVADO · 2026-12-01 19:49:33 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: **APROVADO**

**Campos pessoais tocados:**
- `contestacao_de_questao`: `aluno_id`, a questão e a alternativa (lista fechada de A a D, sem texto do aluno), `estado`, `decidida_por`, `decidida_em` e `justificativa`. A justificativa é texto do professor sobre a questão.
- `gabarito_corrigido`: `corrigido_por`, que é dado do professor como autor.
- `entrega.gabarito` e `entrega.substitui_id`: nenhum dos dois é dado de pessoa.

**Fora da tabela de dados do docs/lgpd.md:** nenhum. As duas tabelas estão em `docs/lgpd.md`, nas linhas 65 e 101, com finalidade, base legal e retenção. A classificação bate com elas:
- `packages/shared/src/privacidade/classificacao.ts` põe a contestação em `trabalho_do_aluno`, ligada a `aluno_id`, e o gabarito corrigido em `registro_de_decisao`, ligado a `corrigido_por`.
- A tarefa não cria nenhum campo proibido para aluno. A contestação não guarda texto livre do aluno: o contrato estrito recusa qualquer chave a mais.

**Autorização por objeto:** ok para o que a tarefa entrega. Ela não cria rota nem repository novo; esses nascem nas tarefas 4.0, 6.0 e 8.0. A matriz (`packages/shared/src/permissao/matriz.ts`) dá:
- `gabarito.*` e `contestacao.*`: `turma_vinculada` só ao professor, `nunca` para coordenação, rede e aluno;
- `minha_atividade.contestar`: `proprio` só ao aluno.

O teste em `matriz.test.ts` prova isso. As chaves estrangeiras compostas com escola e ano (para a tentativa, o artefato e o gabarito corrigido) impedem apontar para outra escola. A troca de id na URL e a resposta igual para "não encontrado" e "sem permissão" só podem ser auditadas quando as rotas existirem. Os três códigos de erro novos são 409 e, pelo contrato, só saem depois da checagem de alcance (`domain.exception.ts`).

**Logs:** limpos. Nenhum log foi acrescentado fora dos testes. A justificativa está declarada como "nunca a log nem a auditoria".

**Auditoria:** a tarefa não cria nenhuma ação que a regra 10 obrigue a auditar. Quem decidiu fica fora do arquivo do titular e continua na auditoria (D85).

**Arquivo do titular (pergunta de fechamento):** o código responde.
- **Contestação:** vai nas duas versões do arquivo, como exceção declarada no PRD §8 (Joaquim, 01/12/2026). Sai sem `decidida_por` e sem `gabarito_corrigido_id`.
- **Lote substituído:** sai como `substituida_por_nova_correcao`, com os números que o aluno já tinha lido. O `case` deixou de ter `else`, então um estado desconhecido não vira mais "em validação".
- **Gabarito corrigido:** vai só no arquivo de quem corrigiu, sem dado de aluno.
- **Ciclo de vida:** a eliminação do aluno e o expurgo do ano apagam a contestação, porque ela cai junto com a tentativa. A retenção é a de `trabalho_do_aluno`, configurável por escola. Na eliminação do professor, o gabarito corrigido fica só com o id dele, como `docs/lgpd.md` declara.
- **Testes:** cobrem tudo isso, em `apps/api/test/arquivo-do-titular.int.test.ts`, `apps/api/test/ciclo-de-vida.int.test.ts`, `apps/worker/test/expurgo-da-escola.int.test.ts` e `packages/core/src/titular/leitura-do-titular.test.ts`.

**Fotos da tela:** nas oito, para /professor/criados e /coordenacao/governanca, só aparece dado sintético. Não aparece nome de aluno nem matrícula. Na governança não há turma nem quem decidiu ("aprovado por um professor"), e o "Fonte ampliada" é uma adaptação, não um diagnóstico. O selo "Substituída" ainda não aparece, porque ninguém grava esse estado nesta tarefa.

**Envio externo:** nenhum. A funcionalidade não usa IA.

**Seed/fixture:** sintético. Os testes usam o `sentinela()`, nomes como "Aluno Sintético" e matrícula `RA` aleatória.

Rodei quatro dos arquivos de teste de unidade (`leitura-do-titular.test.ts`, `matriz.test.ts`, `correcao-e-atencao.test.ts` e `contracts.test.ts`): passaram (95 testes). Não rodei os de integração.

**Bloqueantes:** nenhum.

**Recomendações:**
1. `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49`: `aprovacaoDoItem` cai no ramo `rejeitada` para qualquer estado que não seja `aprovada`. Quando a 5.0 começar a gravar `substituida`, a governança vai mostrar uma decisão aprovada como "rejeitada". Não vaza nada, mas o registro que a coordenação lê fica errado. Precisa ser corrigido antes da 5.0; fica com o `frontend-reviewer` e o `conformidade-reviewer`.
2. Na 6.0 e na 8.0, auditar as rotas novas (`GET` e `POST …/gabarito`, `GET …/contestacoes`, `POST /v1/contestacoes/:id/recusar`) com o teste de trocar o id: o colega na contestação do outro, o professor de outra turma e a escola B, todos com a mesma resposta de "não encontrado".
3. Na 6.0, a correção do gabarito é alteração de nota e de saída de IA aprovada, então precisa de auditoria por alvo que guarde só ids e as alternativas, sem a justificativa.

## infra-guardian · 1ª rodada · APROVADO · 2026-12-01 19:49:39 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: migration
Rate limit: ok (nenhuma rota nova)
Fila e prioridade: ok (nenhum job novo)
Concorrência: protegida
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok (nenhum código novo no caminho quente)
Bloqueantes: nenhum

Recomendações:

1. **Comentário desatualizado.** Em `packages/core/src/atividade/correcao-de-objetiva.repository.ts:148-149`, o comentário ainda diz que o índice "um lote não rejeitado por aplicação" é a segunda barreira contra o segundo lote. Esse índice sai na 0073.
   - Hoje o banco aceita um lote pendente ao lado de um aprovado.
   - Se a correção rodar de novo depois da aprovação, quem barra é só o `hasLoteVigente`, dentro da transação, com a aplicação travada (`encerramento.ts:110-112`). Pela regra 80, item 7, transação com trava basta, mas o comentário engana quem for ler.
   - O texto deve passar a citar `entrega_um_pendente_por_aplicacao` e dizer que o aprovado convive com o pendente. Pode ficar para a 5.0.

2. **`gabarito_corrigido` não tem restrição única, de propósito**: é histórico, e a coluna `anterior` guarda a alternativa que valia antes.
   - O risco: dois professores corrigem a mesma questão do mesmo artefato ao mesmo tempo. Os dois leem o mesmo `anterior` e gravam, e o histórico fica incoerente. É o padrão "busca, verifica, grava".
   - Na 4.0, a escrita deve travar o artefato (`select ... for update`) antes de ler o gabarito efetivo.
   - A 4.0 deve trazer um teste de concorrência para isso: duas correções paralelas resultam em `anterior` encadeado ou em uma das duas recusada.

3. **Índice para a chave `entrega_substitui_da_aplicacao_fk`** (migration 0073, linha 68). A chave aponta da `entrega` para ela mesma, e nenhum índice cobre `substitui_id`.
   - Hoje nada apaga linha de `entrega` em produção; procurei e só achei testes.
   - Se o expurgo um dia passar a apagar entregas, acrescente um índice parcial `(escola_id, substitui_id) where substitui_id is not null` e apague o lote que substitui junto com o substituído, no mesmo comando.

4. **Travas da migration.** Ela roda numa transação só, então:
   - a `entrega` fica com trava exclusiva (ACCESS EXCLUSIVE) até o fim;
   - `tentativa_atividade` (pela chave estrangeira nova) e `atividade_aplicada` (pelo `CREATE INDEX` sem `CONCURRENTLY`) ficam com a escrita bloqueada até o commit.

   Com o volume declarado e o `lock_timeout` de 5 s, isso cabe. Mas o deploy desta migration precisa sair fora do horário letivo, e vale deixar escrito na nota de deploy da spec.

Não consegui rodar `correcao-e-atencao.int.test.ts` aqui, porque a infra de integração não subiu nesta máquina. Avaliei os casos pelo código: um teste mostra os dois índices parciais criados antes de o antigo sair, outro o 23505 no segundo pendente e no segundo aprovado, e outro os três checks validados no fim da migration.

## revisor-geral · 1ª rodada · REPROVADO · 2026-12-01 19:49:40 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: REPROVADO
Escopo: incompleto
Aderência à Tech Spec: divergência em §5.8 ("O rótulo 'Substituída' entra em toda tela que mostra o estado") e em `cenarios.md` §4 ("'Substituída' em toda tela que mostra o estado da entrega")
Portão local: carimbo válido

**Bloqueantes:**

1. `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49` e `apps/web/src/areas/professor/artefatos/entregas.ts:22`. As duas funções que dão o estado da entrega à `ApprovalLine` mandam todo estado que não é `pendente` nem `aprovada` para o ramo `rejeitada`.
   - Na governança da coordenação, o lote `substituida` aparece como "Um professor rejeitou · data" (`Governanca.tsx:43`). O `apps/web/src/components/ui/ai/approval.ts:35` é o que monta essa frase.
   - Em "O que o Assistente fez", do professor, o mesmo lote aparece como "<nome> rejeitou", com o motivo vazio (`Time.tsx:324`).
   - Quem lê é a coordenação, e ela lê que uma correção aprovada por uma pessoa foi rejeitada. A regra 70, item 6, exige responder "quem aprovou".
   - A própria tarefa se contradiz no mesmo arquivo. O vazio novo (`textos-da-governanca.ts:86`) diz que a anterior "aparece aqui como substituída". E o `estadoDoEndereco` agora aceita `?estado=substituida`, que lista justamente essas linhas com o rótulo errado.
   - Nenhuma outra tarefa vai consertar isso. A 2.0 mexe só nas contagens do repository da governança, e a `10_task.md:32` diz que "o rótulo 'Substituída' é da 1.0". A subtarefa 1.4 cobriu os `Record<EstadoDeEntrega, …>` e deixou de fora esses dois `if`/ternários, que o compilador não pega.
   - Correção exigida: as duas funções tratam `substituida` à parte e o rótulo diz "Substituída", com a decisão e a data da aprovação. Se for preciso, ganha variante no tipo `Aprovacao` e em `approval.ts`. Teste de unidade em `textos-da-governanca.test.ts` e em `entregas.test.ts` provando que `substituida` não vira "rejeitou". Se o autor entende que isso é de outra tarefa, precisa dizer qual na `techspec.md` e no `tasks.md`, porque hoje o documento põe na 1.0.

**Recomendações:**

- `packages/core/src/semana/semana.repository.ts:79-83`: a função `comEstadoDoItem` entrou entre o JSDoc da classe ("A escrita do registro é do `AulaRepository`…") e o `export class SemanaRepository`. O comentário da classe passou a documentar a função. Mover a função para antes do JSDoc.
- `packages/shared/src/assistente/artefato.ts:129`: o teto de `correcoesDoGabarito` é `MAXIMO_DE_QUESTOES_POR_ATIVIDADE * MAXIMO_DE_VERSOES_NO_ARTEFATO`. A correção é por questão do original, não por versão, e a mesma questão pode ser corrigida várias vezes. Vale escrever o motivo do teto ou trocá-lo por um que derive da regra.
- `packages/shared/src/atividade/gabarito.ts:655,661,662`: `correcoes`, `aplicacoes` e `abertasDeOutrasTurmas` não têm `.max()`, ao contrário dos outros contratos novos.
- `packages/core/src/db/schema/contestacao-de-questao.ts:97-101`: o JSDoc cita `contestacao_decisao_registrada`, `contestacao_aceita_com_gabarito`, `contestacao_recusada_com_justificativa` e `contestacao_decidida_por_da_equipe`. Os nomes reais têm o prefixo `contestacao_de_questao_`, e quem procurar pelo nome do comentário não acha nada.
- Mesma linha dos bloqueantes, só que com efeito mais fraco: `AtividadesDaTurma.tsx:40` e `Aprovar.tsx:341` também vão para "rejeitada" ou "já decidida" em qualquer estado que não seja `pendente` nem `aprovada`. Depois do `loteDaTela` (2.0) essas telas não devem receber `substituida`, mas convém nomear o estado em vez de confiar no `else`.

As fotos de `/professor/criados` e `/coordenacao/governanca` (escola cheia e vazia, computador e celular) não mostram mudança, e nenhum texto novo aparece nelas. Isso confere com a tarefa, que não oferece o filtro "Substituída" na tela.

## test-engineer · 2ª rodada · REPROVADO · 2026-12-01 19:50:16 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: REPROVADO

Cenários exigidos (tarefa 1.0, só o esquema, os contratos, a matriz e o titular):
- **Caminho feliz:** o lote aprovado e o pendente convivem; a contestação aberta, a aceita ligada ao gabarito e a recusada com justificativa passam; o gabarito corrigido passa nos limites de dentro.
- **Bordas do domínio:**
  - nota alterada depois de lançada: o lote `substituida` no arquivo do titular e na Semana;
  - virada de ano letivo: a FK composta com o ano;
  - aluno eliminado no meio do ano: a contestação dele sai e a do colega fica;
  - professor que sai da escola: o gabarito corrigido fica, só com o id;
  - job de correção executado duas vezes: os índices parciais.
- **Permissão:** o aluno só tem `contestar`; coordenação e rede têm `nunca`. No banco, o aluno e a pessoa de outra escola não corrigem nem decidem.
- **Isolamento:** o artefato, o gabarito e o `substitui_id` de outra escola são recusados; a escola B fica no expurgo.

Cobertos: todas as linhas da tabela "Testes que provam a regra" têm teste com o nome citado, e cada item juntado por ponto e vírgula tem a sua asserção:
- 23505 nos dois índices; dois rejeitados e dois substituídos passam;
- os quatro checks da contestação e a aberta com um dos dois;
- a chave única com outra questão, outro aluno e outra aplicação;
- a FK do `substitui_id` com outra aplicação e outra escola;
- os contratos dos dois lados de cada limite;
- a matriz nos quatro papéis;
- o titular: o colega e o outro professor ficam de fora, e o aluno nunca recebe `gabarito_corrigido`;
- eliminação e expurgo; a classificação; o rótulo e o filtro; a Semana; o 409.

`mutacoes.ts --faltando` fecha em zero. Não há `.skip`, `.only`, mock nem provedor de IA. Os unitários (7 arquivos, 144 casos) passam aqui. O `correcao-e-atencao.int.test.ts` não rodou nesta máquina, porque o compose de teste compartilhado está com despachante e workers de pé e eu não os derrubo. Para ele, dependi do portão.

Bloqueantes:
1. **O ano letivo da FK `gabarito_corrigido_artefato_do_ano_da_escola_fk` não tem caso nem bloco, e um mutante sobrevive.**
   - Onde: `packages/core/drizzle/0073_gabarito_corrigido.sql:54` e o caso em `packages/core/src/db/schema/correcao-e-atencao.int.test.ts:326-332`.
   - O que está errado: o caso se chama "o artefato é da escola **e do ano** da linha", mas só tenta um artefato de outra escola. O `artefato` já tem `UNIQUE("escola_id","id")` (`artefato_escola_id_unico`). Por isso, trocar a FK para `("escola_id","artefato_id") → artefato("escola_id","id")` carrega sem erro, e um gabarito do ano novo apontando um artefato do ano anterior da mesma escola passa. Nada fica vermelho: o caso só cobre a escola de fora, e a guarda de catálogo que exige o ano nas FKs (`mvp-tables.int.test.ts`, `semAno`) só olha `TABELAS_DO_MVP`, que não inclui `gabarito_corrigido` nem `contestacao_de_questao`. É a virada de ano letivo (regra 10, item 2).
   - Correção exigida:
     - acrescentar ao caso um artefato de **outro ano letivo da mesma escola** (um segundo `ano_letivo`), com a linha do gabarito no ano do cenário, esperando `{ codigo: '23503', restricao: 'gabarito_corrigido_artefato_do_ano_da_escola_fk' }`, e manter o caminho que passa;
     - declarar o bloco ` ```mutacao ` que tira `"ano_letivo_id"` dos dois lados da FK, apontando para esse caso.
   - As outras duas FKs novas com ano (`contestacao_de_questao_tentativa_fk` e `contestacao_de_questao_gabarito_corrigido_fk`) não têm esse mutante: o alvo delas só tem unique com o ano, e tirar o ano é erro de carga.

Recomendações (não bloqueiam):
- **Concorrência de verdade, nas tarefas que gravam (4.0, 5.0, 6.0):** hoje os índices `entrega_um_pendente_por_aplicacao` e `entrega_um_aprovado_por_aplicacao` e a chave `contestacao_de_questao_uma_por_aluno_na_questao` são provados em sequência. Para restrição de banco, nesta tarefa basta. Nos serviços, os casos devem ser chamadas em paralelo (`Promise.all`):
  - duplo clique em aprovar o recorrigido: um passa e o outro dá 409, com um só `aprovada`;
  - dois POST de contestação da mesma questão: um 201 e um `JA_CONTESTADA`;
  - duas correções de gabarito simultâneas.
- **O banco aceita coordenação como autor, a matriz não:** o gatilho `exigir_equipe_da_escola` aceita coordenação como `corrigido_por` e `decidida_por` (caso da linha 315), e a matriz dá `nunca` à coordenação em `gabarito.corrigir` e `contestacao.recusar`. Não é defeito desta tarefa, mas a 4.0 e a 6.0 devem provar na rota que a coordenação recebe a mesma resposta do id inexistente.
- **Nome do caso na tabela:** a tabela cita `› o lote substituida sai como "substituída por nova correção"`, e o caso real tem crase (`` o lote `substituida` sai… ``). Vale alinhar para a busca pelo nome achar.
- **`gabaritoDesatualizado` de `atividadeAplicadaSchema`:** não tem caso de tipo (booleano contra texto); só o de `correcaoDoLoteResponseSchema` tem. Custa uma linha no `correcao-e-atencao.test.ts`.

## conformidade-reviewer · 1ª rodada · REPROVADO · 2026-12-01 19:50:17 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: REPROVADO

Caminhos de escrita em Nota: nenhum novo. A tarefa não grava `Nota`, lote nem `substituida`. As duas tabelas novas têm autor humano conferido pelo gatilho `exigir_equipe_da_escola`: `corrigido_por NOT NULL` no gabarito corrigido e `decidida_por` obrigatório em toda contestação que não está aberta. Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente. A contestação e a correção do gabarito são atos do professor, sem IA, e o lote recorrigido nasce pendente.

Aprovação registrada: falta no estado `substituida`. O banco não exige o registro da validação para ele (bloqueante 1), e a tela mostra o lote substituído como rejeitado (bloqueante 2).

Supervisão do tutor: ok. A tarefa não mexe no tutor. A contestação não vai ao Tutor, ao Analista, a prompt nem a indicador.

Autonomia declarada e visível: sim, sem mudança. A matriz nega `gabarito` e `contestacao` à coordenação e à rede, e o aluno só tem `contestar` com alcance `proprio`.

**Bloqueantes:**

1. **O banco aceita lote `substituida` sem o registro da validação (D56; regra 70, itens 1, 3 e 6).**
   - Onde: `packages/core/drizzle/0073_gabarito_corrigido.sql:74`.
   - O que está errado: o gatilho `entrega_lote_aprovado_com_validacao` (função `exigir_validacao_do_lote_aprovado`, última versão na `0023_mvp_restricoes.sql:116-128`) só confere a validação quando `e."estado" = 'aprovada'`. Um lote pode ser inserido já como `substituida`, ou passar de `pendente` direto para `substituida`, sem nenhuma `validacao_do_lote`.
   - Por que importa: o `substituida` conta como "aprovado por gente" na governança (Tech Spec §5.8). O arquivo do titular entrega ao aluno os acertos e o diagnóstico dele (`leitura-do-titular.ts:419-424`). Ou seja, números da IA chegam ao aluno sem validação registrada, e o banco não impede isso "mesmo por fora da API".
   - O teste prova o furo: `packages/core/src/db/schema/correcao-e-atencao.int.test.ts:265` espera que `lote(c, aplicacao, { estado: 'substituida' })` passe sem validação, e o `semearACorrecao` de `apps/api/test/arquivo-do-titular.int.test.ts:1648-1652` semeia o substituído do mesmo jeito.
   - Correção exigida:
     - Na 0073, `CREATE OR REPLACE FUNCTION "exigir_validacao_do_lote_aprovado"` com `e."estado" in ('aprovada', 'substituida')`.
     - Um caso que prova os dois lados: o `substituida` sem `validacao_do_lote` dá 23514 `entrega_lote_aprovado_com_validacao`, por insert e por update a partir de `pendente`; com a validação, passa.
     - Ajustar a linha 265 desse teste e as sementes do titular, para que criem a validação.

2. **A tela mostra o lote substituído como "rejeitou" (regra 70, item 6; Tech Spec §5.8: "o rótulo Substituída entra em toda tela que mostra o estado"; a `10_task.md:32` diz que esse rótulo é da 1.0).**
   - Onde:
     - `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49`: `aprovacaoDoItem` manda todo estado que não é `aprovada` para `{ estado: 'rejeitada', por: 'Um professor', motivo: '' }`.
     - `apps/web/src/areas/professor/artefatos/entregas.ts:22`: `aprovacaoDaEntrega` faz o mesmo.
   - O que está errado: com o `substituida` no tipo, a coluna "Decisão" da governança (`Governanca.tsx:43`, que já aceita `?estado=substituida` pelo `estadoDoEndereco`) diria "Um professor rejeitou". O "O que o Assistente fez" do professor (`Time.tsx:324`) e o `Aprovar.tsx:338` diriam "<nome> rejeitou". A auditoria visível passaria a dizer que um lote aprovado por uma pessoa foi rejeitado. É o mesmo `else` que engole o estado desconhecido, que a tarefa corrigiu no titular e deixou aqui. Nenhuma tarefa posterior cobre esse ponto: a 2.0 só mexe na API.
   - Correção exigida:
     - Um ramo explícito para `substituida` nas duas funções, sem `else`. Pode ser aprovada com "substituída por nova correção", ou um estado próprio em `Aprovacao` (`components/ui/ai/approval.ts`).
     - Um teste em cada arquivo provando que o `substituida` não sai como `rejeitada`.

**Fotos da tela:** nas doze fotos não há item `substituida` (ninguém o grava ainda). Não vi nelas nenhuma violação da minha regra: as saídas aparecem como do Assistente, nenhuma nota aparece, a decisão fica sem nome ("um professor") e não há ranking. O bloqueante 2 não aparece nas fotos; ele vem do código citado acima.

**Recomendações:**
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` também manda todo estado que não é `pendente` nem `aprovada` para `'rejeitada'`. O `loteDaTela` da 2.0 torna isso inalcançável, mas um ramo explícito evita a volta do problema.
- O check `entrega_substitui_so_no_lote` não exige que o `substitui_id` aponte um lote `aprovada` ou `substituida`. Vale um caso na 5.0 provando que a aprovação só substitui o aprovado, com o `where estado = 'aprovada'` que a Tech Spec já prevê.
- No `textos-da-governanca.test.ts`, um caso de `aprovacaoDoItem` para cada um dos quatro estados, para que o próximo estado novo quebre o teste e não a tela.

## test-engineer · 3ª rodada · APROVADO · 2026-12-01 20:24:17 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

Cenários exigidos: a correção exigida na 2ª rodada. A FK `gabarito_corrigido_artefato_do_ano_da_escola_fk` precisava recusar um artefato de outro ano letivo da mesma escola, ter o caminho que passa e ter um bloco de mutação que tira `ano_letivo_id` dos dois lados. Também conferi o que entrou além dela: o gatilho adiado `entrega_lote_aprovado_com_validacao`, que agora vale para `substituida`; o texto do lote substituído nas duas telas; a rejeitada sem justificativa; a escola B semeada no arquivo do titular; e as sementes de `semana-itens` e do arquivo do titular, que passaram a aprovar o lote com a validação antes de marcá-lo `substituida`.

Cobertos:
- **Correção exigida, feita.** O caso `o artefato é da escola e do ano da linha…` (`packages/core/src/db/schema/correcao-e-atencao.int.test.ts:378` em diante) cria pelo `artefatoDeOutroAno` um segundo `ano_letivo` da mesma escola (2027, `planejado`), com turma e artefato dele. Espera `{ codigo: '23503', restricao: 'gabarito_corrigido_artefato_do_ano_da_escola_fk' }` e mantém o caminho que passa.
  - O bloco de mutação troca a FK por `("escola_id","artefato_id")`. A mutante carrega, porque `artefato` tem o `UNIQUE("escola_id","id")` da 0022. Com isso o artefato do outro ano passaria e o caso fica vermelho pelo motivo certo.
- **Gatilho com `substituida`.** O caso `o lote substituida só existe com o registro da validação…` cobre a recusa no insert e no update a partir de `pendente`, confere que o lote continua `pendente` depois da recusa e mostra que os dois passam com a validação na mesma transação.
  - Há três blocos de mutação: um tira o estado da função, outro do `WHEN` e outro tira o `UPDATE OF "estado"`. Os três chegam à cláusula.
  - O bloco que só renomeia a função também ficaria vermelho, mas o gatilho é refeito pelo `DROP` e `CREATE`, então ele não prova nada além dos outros.
- **Texto do lote substituído.** `aprovacaoDoItem` e `aprovacaoDaEntrega` têm teste com o texto exato e com `not.toMatch(/rejeitou/)`. A governança também confere os quatro estados de `ESTADOS_DE_ENTREGA`, de modo que um estado novo quebra o teste, e não a tela.
  - O caso `a rejeitada sem justificativa não inventa motivo` tem bloco próprio.
- **Tabela de testes do documento.** As duas linhas novas citam os testes pelo nome, e os nomes existem.
- **Sem `.skip` e sem mock.** Nada disso esconde a regra nos arquivos alterados.
- **Testes rodados.** Os unitários `textos-da-governanca.test.ts`, `entregas.test.ts` e `correcao-e-atencao.test.ts` passaram: 61 de 61.
  - O de integração não rodou aqui. O compose de teste tem despachantes e workers de pé (vitrine ou e2e de outra pessoa), e não os parei. As mutações já foram provadas pelo portão.

Bloqueantes: nenhum.

Recomendações:
- `apps/api/test/arquivo-do-titular.int.test.ts` (caso `a contestação vai nas duas versões`): o `not.toContain` dos dados da escola B não tem controle positivo. Se `semearACorrecao` deixasse de gravar alguma linha da escola B, o teste continuaria verde sem provar nada. Vale ler as linhas de `contestacao_de_questao` no arquivo de um aluno da B e conferir que `deB.aceita` e `deB.recusada` aparecem lá.
- O `DROP TRIGGER` da 0073 e o corpo da função copiado da 0023 ficam provados só por tabela, como o próprio documento admite. Está aceitável, mas se a 0023 for tocada um dia, a cópia diverge sem nenhum teste dizer.
- Os pontos de concorrência (dois POST de contestação em paralelo, clique duplo em aprovar o recorrigido, duas correções de gabarito ao mesmo tempo) já estão adiados com destino para as tarefas 4.0, 5.0 e 6.0. Nesse destino, a cobrança é de `Promise.all` de verdade.

## frontend-reviewer · 2ª rodada · APROVADO · 2026-12-01 20:24:34 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO
Tela vista: sim (13 fotos lidas, cheia e vazia, computador e celular; `/professor/criados` e `/coordenacao/governanca`)
Estados: ok. Com dado, vazio e erro estão no código e no e2e, e o vazio aparece nas fotos. O carregando eu não confirmei, porque a vitrine não o mostra, e o código desta rodada não o altera.

A correção exigida na rodada 1 foi feita nos dois pontos que o diff toca:
- **Governança:** `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49-57` agora trata `substituida` junto com `aprovada`, com `decididaEm`. O `switch` cobre os quatro estados.
- **Teste da governança:** `textos-da-governanca.test.ts` ganhou um caso com `estado: 'substituida'` e `decididaEm` preenchido. Ele prova que o texto não contém "rejeitou" e que fica "Aprovado por um professor · 04/10, 10h00". Também confere os quatro estados em ordem com `ESTADOS_DE_ENTREGA`.
- **O que a assistente fez:** `apps/web/src/areas/professor/artefatos/entregas.ts:18-29` (`aprovacaoDaEntrega`) recebeu o mesmo tratamento, mantendo o nome de quem aprovou. O teste em `entregas.test.ts` cobre isso. Ele também cobre a rejeição sem justificativa, que não inventa motivo.

Acessibilidade: nas fotos há foco e rótulos de campo, o contraste dos selos e do texto é suficiente, e não há texto técnico nem em inglês. As datas estão no formato brasileiro ("01/12/2026, 20:22", "01/12, 20h22"). Não testei o teclado.

Chromebook fraco: esta rodada só mexeu em funções puras de texto, sem efeito de desempenho. A lista da governança é paginada, com "proxima".

Celular: a 360 px não há rolagem horizontal nem texto cortado fora das reticências dos títulos. A barra inferior que aparece no meio da foto da governança é efeito da captura de página inteira com barra fixa, não defeito. Alvos e ação principal ("Ir para ferramentas") têm tamanho de toque adequado. Os filtros viram o botão "Filtrar", e nada depende de hover.

Ação oficial protegida: sim. Esta rodada só mudou a exibição do registro. Nenhum fluxo oficial novo foi aberto, e a linha da governança continua dizendo "uma pessoa decidiu", sem dizer quem.

Bloqueantes: nenhum.

Recomendações:
- A coordenação não distingue a correção substituída da aprovada: ambas aparecem como "Aprovado por um professor". O texto vazio do filtro já existe em `textos-da-governanca.ts:93` ("Nenhuma correção substituída"), mas o filtro da tela só oferece Todos, Esperando, Aprovados e Rejeitados. Se a coordenação precisar ver as substituídas, é preciso um selo próprio e um item no filtro. Fica para a validação decidir.
- A fotografia do `/professor/criados` truncou o título no celular ("Estequiometria: versão…"). Está dentro do padrão da lista, mas vale o título completo na tela de detalhe.

Arquivos relevantes:
- `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`
- `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts`
- `apps/web/src/areas/professor/artefatos/entregas.ts`
- `apps/web/src/areas/professor/artefatos/entregas.test.ts`

## conformidade-reviewer · 2ª rodada · APROVADO · 2026-12-01 20:24:35 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff mexe só em `entrega` (estado `substituida`) e na validação do lote. O lote `substituida` agora só existe com `validacao_do_lote`, que tem `confirmada_por`, e com `decidida_por` (check `entrega_decisao_registrada`). Todos com autor humano? sim

Decisão autônoma sobre aluno: ausente

Aprovação registrada: ok

Supervisão do tutor: ok. O diff não toca no tutor.

Autonomia declarada e visível: sim. Não mudou nesta rodada.

**As duas correções da 1ª rodada foram feitas:**

1. **O lote substituído agora exige o registro da validação.** Em `packages/core/drizzle/0073_gabarito_corrigido.sql:82-98`, o gatilho é apagado e criado de novo com `WHEN (... estado in ('aprovada', 'substituida'))`. A função `exigir_validacao_do_lote_aprovado` também foi refeita com `e."estado" in ('aprovada', 'substituida')`. O resto do corpo é o mesmo da 0023, inclusive o filtro por escola.
   - O caso novo em `correcao-e-atencao.int.test.ts` prova os dois lados. O lote vai a `substituida` sem a validação: o banco recusa com 23514 `entrega_lote_aprovado_com_validacao`, tanto no insert quanto no update a partir de `pendente`, e o lote continua `pendente`. Com a validação na mesma transação, o insert e o update passam.
   - A linha 265 antiga e as sementes do titular (`arquivo-do-titular.int.test.ts`) e da Semana (`semana-itens.int.test.ts`) agora aprovam o lote com a validação antes de passá-lo a `substituida`.
   - Há mutações registradas para a função, para o `WHEN` e para o `UPDATE OF`.

2. **O lote substituído não aparece mais como "rejeitou".** `aprovacaoDoItem` (`textos-da-governanca.ts`) e `aprovacaoDaEntrega` (`entregas.ts`) tratam cada estado num `switch` próprio, sem `else`; `substituida` sai como aprovada, com quem aprovou e a data.
   - Há um teste em cada arquivo com `not.toMatch(/rejeitou/)`. O da governança cobre também os quatro estados de `ESTADOS_DE_ENTREGA`, então um estado novo quebra o teste antes de quebrar a tela.
   - Rodei os dois arquivos de teste: 44 de 44 passaram.

**Fotos da tela:** olhei as de `/professor/criados` e as de `/coordenacao/governanca`, na escola cheia e na vazia, no computador e no celular. Nenhuma tem lote `substituida`, porque ninguém grava esse estado ainda (fica para a 5.0). Não encontrei violação da regra 70:
- A saída de IA aparece como IA ("Gerado por IA", "Assistente de ensino · Correção de objetiva").
- A decisão diz "Aprovado por um professor", sem nome (D45).
- Nenhuma tela mostra nota ou conceito.
- Na escola vazia os contadores ficam em zero e nada sugere decisão.

Bloqueantes: nenhum

Recomendações:
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` ainda trata como `rejeitada` qualquer estado que não seja `aprovada`, e `Aprovar.tsx:341` também (o segundo vem do registro da 1ª rodada; nesta só reconferi o primeiro). Hoje nenhum dos dois alcança `substituida`, e a correção já está destinada à 2.0 (`loteDaTela`). A 2.0 precisa fechar isso antes de a 5.0 começar a gravar `substituida`, com um teste igual ao desta rodada.
- Na 5.0, ao gravar `substitui_id`, conferir que ele aponta só para lote `aprovada` (já está na tabela de recomendações da tarefa).

## tenancy-guardian · 2ª rodada · APROVADO · 2026-12-01 20:24:38 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

**Tabelas verificadas:** `gabarito_corrigido` e `contestacao_de_questao` não mudaram nesta rodada. Continuam com `escola_id`, `ano_letivo_id`, id UUID e FKs compostas. Em `entrega`, a 0073 refaz o gatilho `entrega_lote_aprovado_com_validacao` e a função `exigir_validacao_do_lote_aprovado`, agora com `estado in ('aprovada', 'substituida')`. A função continua lendo `entrega` e `validacao_do_lote` por `escola_id = NEW."escola_id"`, então o escopo é o mesmo da 0023. Nenhuma tabela nova nesta rodada.

**Queries verificadas:**
- `packages/core/drizzle/0073_gabarito_corrigido.sql:196-212` (gatilho e função), escopo por escola mantido.
- `packages/core/src/semana/semana.repository.ts`: só a função `comEstadoDoItem` mudou de lugar no arquivo, e o escopo continua vindo do contexto.
- `aprovacaoDoItem` e `aprovacaoDaEntrega` na web são só texto de tela, sem leitura de dado.
- Nenhum endpoint, repository ou `@Unscoped()` novo. Nenhuma entrada de `escolaId` vinda do cliente. Nada da camada de rede foi tocado.

**Teste de isolamento:** presente e efetivo para o `ano_letivo_id`. O caso novo "artefato de outro ano da mesma escola" (`correcao-e-atencao.int.test.ts`) quebra se a FK `gabarito_corrigido_artefato_do_ano_da_escola_fk` perder o ano, como a mutação registrada mostra. Para o `escola_id` das FKs compostas, o limite já está declarado na tarefa: um id UUID não se repete entre escolas, então nenhum teste consegue isolar só essa coluna. Isso não bloqueia.

**Bloqueantes:** nenhum. A rodada 1 não exigiu correções.

**Recomendações:**
- `tasks/prd-correcao-e-atencao/1_task.md:1269` diz que "a prova do isolamento por escola" é o caso do arquivo do titular com a escola B semeada (`apps/api/test/arquivo-do-titular.int.test.ts:1680`). Esse caso não quebra se a leitura do arquivo perder só a cláusula de escola. As linhas da escola B são de outro `aluno_id`, e a leitura já filtra pelo aluno do pedido. O caso só prova que dado de outro titular não entra no arquivo. O texto deveria dizer isso. A prova por escola de verdade é a da recomendação da rodada 1: um teste por API, com id da escola B devolvendo 404 igual ao inexistente, na tarefa 6.0, onde nasce o repository de gabarito.
- A tarefa 6.0 continua com essa pendência da rodada 1: o repository tira a escola do contexto, e o 404 da escola B é igual ao do id inexistente. Ela já está na tabela de recomendações sem aplicar.

## revisor-geral · 2ª rodada · REPROVADO · 2026-12-01 20:24:42 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: REPROVADO
Escopo: respeitado
Aderência à Tech Spec: divergência em `techspec.md` §5.8, que diz "O rótulo 'Substituída' entra em toda tela que mostra o estado", e em `cenarios.md` §4, que diz "'Substituída' em toda tela que mostra o estado da entrega"
Portão local: carimbo válido
Bloqueantes:

1. `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:49-53` e `apps/web/src/areas/professor/artefatos/entregas.ts:22-25`. A correção da rodada 1 foi feita pela metade.
   - **O que foi feito:** o lote `substituida` deixou de aparecer como "rejeitou".
   - **O que faltou:** a exigência dizia "o rótulo diz 'Substituída', com a decisão e a data da aprovação". As duas funções agora mandam `substituida` para o mesmo ramo de `aprovada`, com o mesmo texto. Nas telas que não têm selo próprio, o lote substituído ficou idêntico ao aprovado:
     - na Governança da coordenação, a coluna "Decisão" de `Governanca.tsx:43` é o único lugar da linha que mostra o estado;
     - em "O que o Assistente fez", do professor, a linha de aprovação do balão em `Time.tsx:324` também é.
   - **O que o teste trava:** `textos-da-governanca.test.ts:85-86` fixa `'Aprovado por um professor · 04/10, 10h00'` para `substituida`, ou seja, trava o comportamento que a spec não pede.
   - **A contradição continua:** o vazio do filtro em `textos-da-governanca.ts:93` diz que a anterior "aparece aqui como substituída". Só que `?estado=substituida`, que `estadoDoEndereco` aceita, lista linhas que dizem "Aprovado por um professor".
   - **Sem registro da escolha:** a tabela de divergências do `1_task.md` diz "Nenhuma outra divergência". A escolha não está na `techspec.md`, no `cenarios.md` nem no `tasks.md`.
   - **Correção exigida:** criar uma variante para `substituida` no tipo `Aprovacao` e em `textoDaAprovacao`, em `apps/web/src/components/ui/ai/approval.ts`. Ela mantém quem aprovou e a data, e o texto diz "Substituída", por exemplo "Aprovado por um professor · 04/10, 10h00 · substituída por nova correção". Usar a variante nas duas funções. Trocar os casos de `textos-da-governanca.test.ts` e `entregas.test.ts` para provar duas coisas: o texto contém "Substituída" (ou "substituída") e não contém "rejeitou".
   - **Saída alternativa:** se o autor quer manter a saída mínima, precisa registrar a divergência em `techspec.md` §5.8, em `cenarios.md` §4 e na tabela de divergências do `1_task.md`, com o motivo, e também tirar do vazio em `textos-da-governanca.ts:93` a promessa "aparece aqui como substituída".

Conferi as outras correções da rodada e estão feitas:
- a migration 0073 refaz o gatilho e a função com `in ('aprovada', 'substituida')`, igual à 0023 exceto pelo estado;
- há caso de integração dos dois lados, no insert e no update;
- as sementes do titular e da Semana passaram a ter a validação;
- o caso do artefato de outro ano foi incluído;
- o JSDoc foi movido e os nomes de constraint foram corrigidos;
- a escola B entrou no arquivo do titular;
- as linhas da tabela "Testes" foram alinhadas.

As fotos de `/professor/criados` e `/coordenacao/governanca`, na escola cheia e na vazia, não mostram mudança. É o esperado, porque ninguém grava `substituida` nesta tarefa. Por isso o defeito acima não aparece em foto, só no código e no teste.

Recomendações:
- `textos-da-governanca.ts:71` (`estadoDoEndereco`): aceita `?estado=substituida` sem opção marcada no filtro. Já está destinado à 2.0 na tabela "Recomendações sem aplicar"; só não deixe sumir.
- `entregas.ts` e `textos-da-governanca.ts`: o comentário "(regra 70, item 6)" está repetido nas duas funções. Quando a variante própria existir, ele fica no tipo `Aprovacao`, em `approval.ts`, e não precisa ficar em cada função.

Arquivos citados:
- apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
- apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts
- apps/web/src/areas/professor/artefatos/entregas.ts
- apps/web/src/areas/professor/artefatos/entregas.test.ts
- apps/web/src/components/ui/ai/approval.ts
- apps/web/src/areas/coordenacao/governanca/Governanca.tsx
- apps/web/src/areas/professor/assistente/Time.tsx
- tasks/prd-correcao-e-atencao/techspec.md

## privacy-guardian · 2ª rodada · APROVADO · 2026-12-01 20:24:58 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

Campos pessoais tocados: nenhum campo novo nesta rodada. O diff mexe nos campos que já foram auditados na 1ª rodada (`contestacao_de_questao`, como `trabalho_do_aluno`, e `gabarito_corrigido`, como `registro_de_decisao`). O que mudou foi o gatilho adiado da 0073, que agora cobre `aprovada` e `substituida`, e o texto da aprovação nas duas telas.

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. A tarefa não cria rota. O caso do arquivo do titular agora semeia uma escola B com contestações, gabarito corrigido e justificativa próprios, e confere que nada disso aparece no arquivo da escola A, nas versões `completa` e `coordenacao` (`apps/api/test/arquivo-do-titular.int.test.ts:1672-1680`). O que não aparece continua valendo: o id de quem decidiu, a contestação do colega e o gabarito corrigido (linha 1688).

Logs: limpos. O diff não acrescenta nenhum log.

Auditoria: presente onde a tarefa toca. A mudança fortalece o D56: o banco recusa o lote `substituida` sem `validacao_do_lote`, com 23514 `entrega_lote_aprovado_com_validacao`, tanto no insert quanto no update que sai de `pendente`. O caso que prova isso está em `packages/core/src/db/schema/correcao-e-atencao.int.test.ts:323-342`, e os mutantes da migration estão registrados. A auditoria da correção do gabarito (alteração de nota) continua indo para a 6.0, onde a rota nasce. Já estava no plano.

Envio externo: nenhum.

Seed/fixture: sintético. Os nomes vêm de `sentinela(...)`, "AlunoDeB", "ColegaDeB" e "ProfessorDeB". As fotos mostram "Colégio sintético da vitrine", "Professora Sintética Helena" e "Coordenadora sintética".

Fotos da tela, pela regra 20:
- **Governança, coordenação, escola cheia e vazia, no computador e no celular:** as linhas mostram função, série, data e "Aprovado por um professor · 01/12, 20h22". Não aparece nome de aluno, turma nem nome de quem decidiu, como promete `aprovacaoDoItem` (`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:47-57`). O lote `substituida` cai no mesmo texto de aprovado e não vira "rejeitou".
- **Criados, professora (`professora--professor-criados--computador.png`):** aparece o título do material, o tipo, "Fonte ampliada" (que é adaptação, não diagnóstico, como pede o D35) e a turma da própria professora. Não aparece dado de aluno.
- **Escola vazia:** a tela mostra só o texto de vazio, sem nenhum dado.

Correções da rodada anterior: nenhuma exigida. Das recomendações de privacidade da 1ª rodada, `aprovacaoDoItem` caindo em "rejeitada" foi aplicada nas duas telas, com teste e mutante. As outras duas foram para as tarefas 6.0 e 8.0, onde as rotas nascem: a auditoria por alvo na correção do gabarito, e a troca de id com resposta igual à do inexistente.

Bloqueantes: nenhum.

Recomendações:
- **Isolamento por escola:** os casos de banco "de outra escola" não isolam sozinho o `escola_id` da FK, e o próprio comentário do teste admite isso. Hoje quem prova o isolamento é o arquivo do titular. Quando a 6.0 criar o repository do gabarito, o teste por API com o id da escola B precisa responder 404, igual ao inexistente. Esse teste já está na tabela de "Recomendações sem aplicar"; só não pode se perder.
- **Telas que ainda dizem "rejeitada":** `AtividadesDaTurma.tsx:40` e `Aprovar.tsx:341` ainda caem em "rejeitada" para qualquer estado diferente de `pendente`. Hoje não chega `substituida` a essas telas, mas a tarefa 2.0 precisa garantir isso com teste.

## infra-guardian · 2ª rodada · APROVADO · 2026-12-01 20:25:06 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO
Caminho quente tocado: migration
Rate limit: ok (não se aplica; o diff não cria rota)
Fila e prioridade: ok (não se aplica; o diff não cria job)
Concorrência: protegida (o diff só traz restrições de banco; os casos com `Promise.all` ficam com as tarefas 4.0, 5.0 e 6.0, que criam os serviços)
Índice e paginação: ok
Degradação de IA: não se aplica
Migration: compatível
Métrica e alerta: ok (não se aplica; nada novo no caminho quente)
Bloqueantes: nenhum

O que conferi no diff desde a rodada aprovada:

- **A trava e o tempo do gatilho refeito** (`packages/core/drizzle/0073_gabarito_corrigido.sql:82-98`). O `DROP TRIGGER`, o `CREATE OR REPLACE FUNCTION` e o `CREATE CONSTRAINT TRIGGER` rodam na mesma transação do `migrar`. Nessa hora a transação já segura a trava exclusiva de `entrega`, pedida pelo `ADD COLUMN` e pelo `DROP CONSTRAINT` antes. Então nenhuma trava nova entra na espera dos 5 s do `lock_timeout`. As três instruções só mexem em catálogo e não leem a tabela, então o tempo que acrescentam é desprezível. Também não existe intervalo sem gatilho: a troca só aparece para os outros no commit.
- **O custo do gatilho em execução.** A função faz duas buscas por linha, e as duas usam índice. A primeira acha `entrega` pelo `id`, a chave primária. A segunda acha `validacao_do_lote` pelo índice único `validacao_do_lote_uma_por_lote (escola_id, entrega_id)`, da 0022. O gatilho continua adiado e só dispara para o tipo `lote_de_correcao` nos estados `aprovada` e `substituida`. Não acrescenta nada à manhã de segunda.
- **Compatível com o código anterior.** Nenhuma linha de antes tem `substituida`, e o código anterior não grava esse estado, então nada de antes é recusado. O `aprovada` passa pelo mesmo corpo da função da 0023. Os únicos lugares que gravam `substituida` por SQL são os testes `arquivo-do-titular.int.test.ts:1655`, `semana-itens.int.test.ts:214` e `correcao-e-atencao.int.test.ts`, e todos já criam o registro da validação antes de gravar.
- **Web e Semana.** `aprovacaoDoItem`, `aprovacaoDaEntrega` e `comEstadoDoItem` são funções puras ou foram só movidas no arquivo. Nenhuma query mudou.

Recomendações:
- A nota de deploy da 0073 fora do horário letivo continua pendente para a tarefa de fechamento. Ela vale mais agora, porque a transação também troca o gatilho de `entrega`.
- Na 5.0, a aprovação do recorrigido grava `aprovada` no lote novo e `substituida` no anterior. O teste de concorrência dessa aprovação (dois cliques simultâneos) precisa conferir que o gatilho adiado e o índice `entrega_um_aprovado_por_aplicacao` levam a uma única aprovação, sem erro 500 cru para a professora.

## frontend-reviewer · 3ª rodada · APROVADO · 2026-12-01 20:58:27 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO
Tela vista: sim (11 fotos lidas: Criados da professora e Registros da coordenação, cheia e vazia, no computador e no celular). A variante `substituida` não aparece em nenhuma foto, porque a semente da vitrine não tem lote substituído. Revisei esse caso pelo código e pelos testes.
Estados: ok. Com dado e vazio estão nas fotos. O vazio convida: "Nada gerado ainda", com o botão "Ir para ferramentas", e "A IA ainda não gerou nada nesta escola", com o próximo passo. Carregando e erro não mudaram desde a rodada aprovada.
Acessibilidade: ok. O selo `info` leva o ícone "i" além da cor e o texto é obrigatório pelo tipo (`StatusBadge.tsx`), então o estado nunca é só cor. Nada do diff mexe em teclado ou foco.
Chromebook fraco: sem mudança. O diff só troca texto e família de selo.
Celular: ok. Os dois prints de 360 px não têm rolagem horizontal nem texto cortado, e o selo quebra linha dentro do bloco. Na Governança, `celular-2` mostra o selo "Aprovado por um professor · 01/12, 20h57" quebrando em duas linhas sem sair do cartão. O texto novo, mais longo, vai quebrar do mesmo jeito, porque o `StatusBadge` usa `max-w-full`, `min-w-0` e `break-words`. Nenhuma das telas rola a 1366 × 768.
Ação oficial protegida: sim. A tarefa não adiciona ação oficial. A linha de aprovação continua mostrando quem decidiu e quando (`approval.ts:38-48`), e a substituída nunca diz "rejeitou". Isso é coberto por `approval.test.ts`, `entregas.test.ts`, `textos-da-governanca.test.ts` e `Message.test.tsx`.
Bloqueantes: nenhum.

A recomendação da rodada anterior foi atendida: a variante `substituida` existe em `components/ui/ai/approval.ts:14`. O texto sai como "… · substituída por nova correção" (`approval.ts:43-44`), e a família é `info` (`ApprovalLine.tsx:6`). `aprovacaoDoItem` (`textos-da-governanca.ts:50-53`) e `aprovacaoDaEntrega` (`entregas.ts:22-25`) usam essa variante. O `docs/interface.md` foi atualizado no selo de IA e na Governança, e a divergência entrou na tabela da tarefa.

Recomendações:
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40`: `estadoDaAtividade` devolve `'rejeitada'` ("Correção rejeitada") para qualquer estado de entrega que não seja `aprovada` nem `pendente`. Um lote `substituida` apareceria como rejeitado. Hoje ninguém grava `substituida`, e este arquivo não está no diff. Quando a tarefa que grava o estado (`loteDaTela`) entrar, o `estadoDaAtividade` precisa tratar `substituida` à parte, senão a contradição ("rejeitou") volta na tela da professora.
- O filtro "Estado" da Governança (Todos, Esperando o professor, Aprovados, Rejeitados) não tem item para os substituídos. Eles ficam em "Todos" e talvez em "Aprovados". Se a coordenação precisar isolá-los, falta um item próprio.
- Vale uma foto com a semente trazendo um lote `substituida`, para ver o selo cinza em 360 px.

## revisor-geral · 3ª rodada · APROVADO · 2026-12-01 20:58:28 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO
Escopo: respeitado
Aderência à Tech Spec: ok
Portão local: carimbo válido ("portão local válido para o código atual (typecheck, lint, segredo, dependencias, unidade, alvo)")
Bloqueantes: nenhum

A correção da 2ª rodada foi feita pela primeira saída, e está completa:
- **O tipo e o texto da aprovação:** `apps/web/src/components/ui/ai/approval.ts` ganhou a variante `substituida`, com quem aprovou e quando. `textoDaAprovacao` agora escreve "… · substituída por nova correção" e cobre os quatro estados num `switch` que a compilação obriga a completar.
- **As duas funções das telas:** `aprovacaoDoItem` (`textos-da-governanca.ts:52-53`) e `aprovacaoDaEntrega` (`entregas.ts:24-25`) devolvem a variante própria, e o lote substituído deixou de cair no ramo de `aprovada`.
- **A cor:** `ApprovalLine.tsx:6` dá a cada estado decidido a sua cor (família) num mapa completo. O substituído sai em `info`, nunca em `erro`. Isso vale para a Governança (`Governanca.tsx:43`) e para "O que o Assistente fez" (`Time.tsx:324`).
- **Os testes:** `textos-da-governanca.test.ts`, `entregas.test.ts`, `approval.test.ts` e `Message.test.tsx` provam o texto com "substituída", a ausência de "rejeitou", o `data-aprovacao="substituida"` e a família `info`.
- **A documentação da decisão:** a decisão de texto e cor está em `techspec.md` §5.8, `cenarios.md` §4, `docs/interface.md` (selo de IA e Governança) e na tabela de divergências do `1_task.md:105`.
- **A frase do vazio:** "aparece aqui como substituída", em `textos-da-governanca.ts:93`, agora corresponde ao que a linha mostra.

As fotos (`.processo/vitrine/coordenacao--coordenacao-governanca--computador.png` e `professora--professor-criados--computador.png`) não mostram nenhum lote substituído. É o esperado: nesta tarefa ninguém grava `substituida`. Também não aparece nada que a tarefa não tenha pedido.

Recomendações:
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` e `Aprovar.tsx:341` ainda tratam como rejeitado qualquer estado que não seja `pendente` nem `aprovada`, e com isso o `substituida` também. O adiamento para a 2.0 está registrado em `1_task.md:1403`. A 2.0 precisa fechar isso, com teste, antes que alguém grave `substituida` (4.0 e 5.0).
- `Message.test.tsx`: o teste "cada situação da aprovação tem a sua família" lista três estados e deixa o `substituida` de fora. Esse caso é coberto pelo teste anterior. Pôr os quatro estados na mesma lista faria o próximo estado novo quebrar ali também.
- O verbo muda de gênero conforme a tela: "Aprovado por um professor" na Governança e "Aprovada por Camila Souza" no professor. Bate com o que já acontece com a aprovada, mas convém confirmar com o `frontend-reviewer` que a diferença é intencional.

## conformidade-reviewer · 3ª rodada · APROVADO · 2026-12-01 20:58:36 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

Caminhos de escrita em Nota: nenhum caminho novo nesta rodada. O diff mexe só na tela, nos testes e na documentação. Os caminhos que já tinham sido auditados na 2ª rodada (a entrega `substituida` presa à validação pelo gatilho `entrega_lote_aprovado_com_validacao`) não mudaram. Todos com autor humano? sim.

Decisão autônoma sobre aluno: ausente.

Aprovação registrada: ok. A nova variante `substituida` do tipo `Aprovacao`, em `apps/web/src/components/ui/ai/approval.ts:189`, só existe com `por` e `quando`, como a aprovada e a rejeitada. Assim a tela não consegue mostrar um lote substituído sem dizer quem aprovou e quando. O texto mantém o autor e a data da aprovação e acrescenta "substituída por nova correção" (`approval.ts:212`). Nunca diz "rejeitou", e a rejeição continua com motivo só no estado `rejeitada` (`approval.ts:53`). O selo sai em família `info`, nunca `erro` (`ApprovalLine.tsx:84`). Com isso a auditoria (item 6) continua respondendo "quem aprovou e quando" também para o lote trocado, e agora mostra que ele foi trocado. Na Governança, a variante continua sem nome, com `por: 'um professor'` (`textos-da-governanca.ts:34`), e respeita a D45 e a D64.

Supervisão do tutor: ok. O diff não mexe no tutor.

Autonomia declarada e visível: sim, sem mudança. A tela da Governança continua com "Como cada IA trabalha" e o texto que explica a aprovação.

Fotos da tela: nenhuma mostra um lote `substituida`, porque a tarefa ainda não grava esse estado (a gravação fica para a 4.0 e a 5.0). Então a variante nova só está provada pelos testes de unidade: `approval.test.ts`, `Message.test.tsx`, `entregas.test.ts` e `textos-da-governanca.test.ts`, com as mutações registradas no `1_task.md`. O que as fotos mostram está de acordo com a regra 70:
- **Criados da professora** (`professora--professor-criados--computador.png` e `--celular.png`): o item pendente aparece como "Esperando você", nada aparece como aprovado sem autor, e não há nota nem sugestão de nota.
- **Governança da coordenação** (`coordenacao--coordenacao-governanca--celular-2.png`): diz "Aprovado por um professor · 01/12, 20h57", em `ok`, sem nome, e não tem coluna nem filtro por professor.
- **Escola vazia** (`vazia--*`): mostra zeros e o vazio com o selo "IA". Nada induz uso, e "Sair" está à vista.

Bloqueantes: nenhum.

Recomendações:
- **Concordância.** Na Governança e no `approval.ts` padrão, a frase fica "Aprovado por um professor · … · substituída por nova correção": o masculino "Aprovado" ao lado do feminino "substituída". Na lista do professor, "Aprovada … substituída" concorda. Vale alinhar o texto na Governança, por exemplo "· substituído por nova correção" ou "· trocado por nova correção", ou dar um verbo próprio à substituída. Não bloqueia.
- **Prova na tela.** Quando a 4.0 ou a 5.0 passarem a gravar `substituida`, incluir na vitrine (escola cheia) um lote substituído. Assim a linha "· substituída por nova correção" em `info` fica provada também na foto da Governança e de "O que o Assistente fez", e não só na unidade.

Arquivos relevantes:
- apps/web/src/components/ui/ai/approval.ts
- apps/web/src/components/ui/ai/ApprovalLine.tsx
- apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts
- apps/web/src/areas/professor/artefatos/entregas.ts

## tenancy-guardian · 3ª rodada · APROVADO · 2026-12-01 20:58:45 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

Tabelas verificadas: nenhuma tabela nova nesta rodada. O diff `400549ba..0837f01c` não mexe em migration nem em schema. A `gabarito_corrigido` e a `contestacao_de_questao` não mudaram desde a 2ª rodada. O SQL e o schema na árvore de trabalho são idênticos aos da árvore auditada.

Queries verificadas: nenhuma query, repository ou endpoint nesta rodada. A mudança fica toda na web e só decide como mostrar o estado `substituida`:
- `apps/web/src/components/ui/ai/approval.ts`
- `apps/web/src/components/ui/ai/ApprovalLine.tsx`
- `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts`
- `apps/web/src/areas/professor/artefatos/entregas.ts`

Na Governança, `aprovacaoDoItem` continua devolvendo `por: 'um professor'` também para `substituida`. Assim, a coordenação não ganha nenhum caminho novo para ver o nome de quem aprovou (D45). Nenhum `escolaId` entra por corpo ou por query string, nenhum `@Unscoped()` foi adicionado, e a camada de rede não foi tocada.

Teste de isolamento: presente e efetivo. O teste é `packages/core/src/db/schema/correcao-e-atencao.int.test.ts`, já auditado na 2ª rodada e sem alteração nesta.

Bloqueantes: nenhum.

Recomendações:
- `apps/web/src/areas/coordenacao/governanca/textos-da-governanca.test.ts`: o caso de `substituida` testa o texto, mas não diz que o nome nunca aparece. Vale incluir nele um `not.toMatch` com o nome de quem decidiu, como já existe para "aprovada" e "rejeitada". Assim, uma mudança futura que passe `decididaPor` adiante na variante nova quebra o teste.

Correções exigidas na rodada anterior: nenhuma, então não havia o que conferir.

## test-engineer · 4ª rodada · APROVADO · 2026-12-01 20:58:59 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

**Cenários exigidos (o que mudou nesta rodada).** O lote substituído aparece em duas telas: na Governança (`aprovacaoDoItem`) e em "O que o Assistente fez" e na lista do professor (`aprovacaoDaEntrega`). Nas duas ele mantém quem aprovou e quando, acrescenta "substituída por nova correção", sai em família `info` e nunca diz "rejeitou" nem sai em `erro`. Os quatro estados têm cada um o seu texto, a substituída não tem motivo, e a família de pendente, aprovada e rejeitada continua a mesma.

**Cobertos:**
- `approval.test.ts › a substituída diz quem aprovou, quando, e que foi substituída: nunca "rejeitou"`: confere o texto exato, a ausência de "rejeitou" e que não há motivo.
- `Message.test.tsx › a aprovação do lote substituído diz que foi substituída, em família info, e nunca em erro`: passa pela `AIMessage`, que é o caminho do `Time.tsx`, e confere `data-aprovacao="substituida"` e `data-estado="info"`.
- `Message.test.tsx › cada situação da aprovação tem a sua família`: pendente, `ok` e `erro`.
- `textos-da-governanca.test.ts › o lote substituído por uma correção nova é aprovado por um professor e marcado como substituído…`: tem o texto exato e a lista dos quatro estados, e o próximo estado novo quebra este teste.
- `entregas.test.ts › o lote substituído por uma correção nova diz quem aprovou, quando, e que foi substituído…`: confere a variante devolvida e o texto.
- Os quatro arquivos passam: 59 testes verdes (`npx vitest run` em `apps/web`).

**Mutações.** Cada cláusula nova do diff tem o seu bloco:
- os três `case` de `textoDaAprovacao`;
- os três `case` de `aprovacaoDoItem` e de `aprovacaoDaEntrega`, incluindo tirar o rótulo `case 'rejeitada'`;
- as três entradas de `FAMILIA_DA_DECIDIDA`;
- o ramo `pendente` da `ApprovalLine`.

Conferi cada bloco contra o teste que ele cita, e cada um chega à cláusula pelo motivo certo. Onde o bloco declara `falha: not.toMatch(/rejeitou/)`, essa asserção é a primeira do caso. Todos os nomes de teste citados existem no arquivo indicado. A tabela de testes do documento (linha "a aprovação do lote substituído, nas duas telas") cita os quatro testes pelo nome, e todos existem.

**Bloqueantes:** nenhum. Não há `.skip`, nenhum mock esconde a regra e não há IA nem concorrência neste diff.

**Recomendações:**
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` ainda transforma qualquer estado diferente de `pendente` e `aprovada` em "Correção rejeitada". O mesmo vale para `Aprovar.tsx:341`, segundo o registro da 1ª rodada do `revisor-geral`. Os dois já estão adiados para a 2.0 na tabela de achados de `tasks/prd-correcao-e-atencao/1_task.md` e não alcançam esta tarefa, porque ninguém grava `substituida` ainda. A validação da 2.0 precisa confirmar que o teste de `estadoDaAtividade` ganhe o caso `substituida`.
- O laço `cada situação da aprovação tem a sua família` (`apps/web/src/components/ui/ai/Message.test.tsx`) poderia incluir também a substituída, para a tabela `FAMILIA_DA_DECIDIDA` ficar provada num lugar só. Hoje ela está coberta pelo caso separado, então isto é só organização.
- Nenhum teste renderiza a `Governanca.tsx` com um item `substituida`. A cobertura vem de `aprovacaoDoItem` mais a `ApprovalLine` compartilhada, o que basta hoje. Quando a 4.0 ou a 5.0 passarem a gravar `substituida`, vale um caso de tela.

## privacy-guardian · 3ª rodada · APROVADO · 2026-12-01 20:59:01 · `tasks/prd-correcao-e-atencao/1_task.md`

VEREDITO: APROVADO

Esta é a 3ª rodada. Auditei só o que mudou desde a 2ª (que foi aprovada), de `400549ba` a `0837f01c`. A 2ª rodada não tinha deixado nenhuma correção exigida.

O que mudou é só texto na web: o tipo `Aprovacao` ganhou uma situação nova para o lote substituído, `substituida`, com quem aprovou, a data e "substituída por nova correção", em família `info`. Mudaram também `aprovacaoDoItem`, `aprovacaoDaEntrega`, `ApprovalLine`, os testes e os documentos (`docs/interface.md`, `cenarios.md`, `techspec.md`, `1_task.md`). Não mudou nada em schema, migration, repository, rota, log, storage nem envio de IA.

Campos pessoais tocados: nenhum campo novo. O diff só mexe no texto do autor da aprovação, e ele vem de campos que já existiam (`decidida_por`, `decididaEm`).

Fora da tabela de dados do docs/lgpd.md: nada.

Autorização por objeto: ok. A rodada não criou rota nem consulta nova.
- Na Governança, o lote substituído continua sem nome de pessoa: diz "um professor" (`apps/web/src/areas/coordenacao/governanca/textos-da-governanca.ts:34`). Isso cumpre a D45 e a regra 70, item 8.
- Nome de quem aprovou só aparece em "Criados", que é a lista da própria professora (`apps/web/src/areas/professor/artefatos/entregas.ts:70`). É o mesmo critério que o estado "aprovada" já usava.

Logs: limpos. O diff não adiciona nenhum log.

Auditoria: presente. A rodada não traz ação nova que precise de registro.

Envio externo: nenhum.

Seed/fixture: sintético. As fotos mostram "Colégio sintético da vitrine cheia bc619e69", "Professora Sintética Helena 35170a64", "Coordenadora sintética 3b9074c6" e "2ºB 35170a64".

Fotos: conferi as dez. Na Governança, a coordenação vê só "Aprovado por um professor · 01/12, 20h57", sem nome, turma nem aluno, e a página diz que quem decidiu fica na auditoria (`coordenacao--coordenacao-governanca--celular-2.png`). Em "Criados", a professora vê os próprios itens, sem dado de aluno. As fotos da escola vazia não mostram dado nenhum.

Bloqueantes: nenhum.

Recomendações:
- Nenhuma foto tem um lote substituído, porque nada grava esse estado ainda (é a expansão da §7c, nas tarefas 4.0 e 5.0). Quando essas tarefas entrarem, a vitrine deve ganhar uma entrega substituída. Assim dá para confirmar na tela que a Governança continua mostrando "um professor" e não o nome de quem aprovou.

Pergunta de fechamento: a resposta continua a mesma da 2ª rodada. O arquivo do titular já mostrava o lote substituído como "substituída por nova correção", e esta rodada só levou a mesma frase para a linha de aprovação da Governança e de "Criados".

## infra-guardian · 3ª rodada · APROVADO · 2026-12-01 20:59:02 · `tasks/prd-correcao-e-atencao/1_task.md`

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
- `apps/web/src/areas/professor/atividades/AtividadesDaTurma.tsx:40` trata todo estado da entrega que não seja `aprovada` como `rejeitada`. Esta rodada não mexeu nesse arquivo, e por enquanto nenhum código grava `substituida`. Quando as tarefas 4.0 e 5.0 começarem a gravar esse estado, o lote substituído vai aparecer como rejeitado nessa tela. Vale registrar isso para a tarefa da tela, porque não é assunto de carga.

Esta rodada mudou só a web. O que entrou foi a variante `substituida` do tipo `Aprovacao` e a escolha da cor do selo em `ApprovalLine.tsx`, que agora vem de um mapa fixo por estado. Também mudaram o texto e os testes de `aprovacaoDoItem` e `aprovacaoDaEntrega`, além de `docs/interface.md`, `cenarios.md`, `techspec.md` e o documento da tarefa. Nada disso cria request, query, job, chamada de IA, migration ou estado guardado no servidor, então nada muda às 10h com sessenta turmas. A rodada anterior não deixou correção exigida.
