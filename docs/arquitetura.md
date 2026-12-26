# Arquitetura

## Princípios

1. **Portabilidade.** Hospedagem e provedor de modelo em aberto; rede pública pode exigir
   dado no Brasil. Tudo em container, nada proprietário no caminho crítico.
2. **Isolamento por escola acima de tudo.** É a decisão que não pode ser retrabalhada.
3. **Web-first e responsiva**, do computador fraco de escola (Chromebook como referência)
   ao celular (D51). Sem app nativo, sem fluxo que dependa de celular (Lei 15.100/2025, D43).
4. **Aprovação humana no caminho de tudo que vale.** Exigência do CNE.

## Desenho

Quem chega ao código começa pelo `docs/guia-do-desenvolvedor.md`: onde fica cada coisa, o caminho de uma
requisição, as receitas e a tabela "se você vem do Spring Boot".

```
apps/web          React + Vite + TS   coordenação, professor, aluno, operação Turmma (família depois)
apps/api          NestJS + TS         API REST, domínio, autorização; hoje também executa as tarefas de IA (D77)
apps/despachante  Node + TS           lê o outbox (job_registro) e publica no BullMQ, por vaga de escola
apps/worker       BullMQ              executa os jobs: expurgo, retenção, pedidos do titular, rotinas
apps/realtime     socket.io           hoje só o canal /sistema; a sala ao vivo por turma é do F10
packages/shared   zod                 contrato de pedido e resposta, códigos de erro, matriz de permissão
packages/core   TS                  contexto, guardas, erro, schema e migrations, fila, IA, limite, log, e os repositories da estrutura e da decisão (`estrutura/`, subcaminho `@educa/core/estrutura`), que a API e o worker usam

Postgres 18 · Redis (fila e cache) · S3-compatível · LLMProvider (falso | OpenAI-compatível)
```

A direção das dependências é `shared ← core ← apps`, e a web depende só de `shared`. O `dependency-cruiser`
(`tools/guardas/camadas.cjs`, que o `npm run lint` roda pelo `guarda:camadas`) reprova o import contra essa direção, a
app que importa outra app, a produção que importa teste e qualquer ciclo de import.

## Camadas do backend

```
módulo/recurso
 ├── controller     HTTP: valida a entrada pelo esquema de shared, chama o service, zero regra
 ├── service        regra de negócio; valida a resposta pelo esquema de shared
 ├── repository     único acesso a dados, escopo de tenant sempre, lido do contexto
 └── contrato       esquema zod de pedido e resposta em packages/shared, nunca a linha serializada
```

Nas camadas, o mesmo `dependency-cruiser` reprova o controller que importa repository ou Drizzle, o service que importa
Drizzle e o repository que importa service ou controller. O tamanho tem catraca: função acima de 10 de complexidade, 80
linhas de código ou 4 níveis de aninhamento reprova o ESLint, e o que já passava disso em 22/10/2026 está em
`eslint-suppressions.json`, que só encolhe (`tools/guardas/catraca.test.ts`). Em produção só se lança erro com tipo:
`DomainException` com o `ErrorCode`, uma classe do módulo, ou `InvariantException` para o que não pode acontecer, com o
motivo em texto fixo (lint `guardas/erro-tipado`, regra 00, item 9).

**As pastas.** Uma por módulo de domínio. Nos módulos com vários recursos (`estrutura`, `operacao`, `sala` e
`atividade`), cada recurso tem a sua subpasta, com o controller, o service, o repository e os testes dele
(`estrutura/turma/`); a `sessao/` se parte por fluxo (`login/`, `convite/`, `refresh/`...), com a `tenant/`, que
resolve a escola antes de haver sessão. As primitivas da entrada (senha, hash, cookie, desafio, os contadores e o
semáforo do hash) ficam em `credencial/`, sem módulo Nest; de fora, `sessao/` e `credencial/` só se importam pelo
`index.ts` de cada uma. A paginação fica em `http/pagination.ts`, os casos de uso de rede e escola em `operacao/escola/`,
e `ops/` tem só os comandos de terminal e os repositories deles. Nenhuma pasta de produção da API ou da web passa de 25
arquivos direto nela (`tools/guardas/tamanho-das-pastas.test.ts`). O mapa completo está no guia, seção 4.

**A entrada.** O controller valida pelo `ZodValidationPipe` do NestJS, com o esquema de `shared`
(`packages/core/src/pipes/`), e o `IdPipe` lê o id do caminho. Todo controller de `apps/api/src` valida assim: o ESLint
reprova `@Body()`, `@Query()` e `@Param()` sem pipe, e `@Req()` cru fora de `sessao/` e `operacao/`. A resposta passa pelo
esquema de resposta no service, e o mesmo esquema valida a leitura na web (D81).

Módulos montados (`apps/api/src/app.module.ts`):
- de domínio: `estrutura` (escola, ano letivo, série, turma, disciplina, vínculo, lista), `professores`, `material`,
  `ia`, `assistente`, `artefato`, `entrega`, `atividade`, `tutor`, `governanca`, `privacidade`, `sala`, `operacao`,
  `sistema` e `sessao`;
- de infraestrutura: `DatabaseModule`, `RateLimitModule` e `UsageModule`.

Os módulos de ingestão, questão, avaliação, correção, nota e notificação nascem nas fases deles (F4, F6, F13, F17).

## Multi-tenant

Escopo aplicado no repository, lido do contexto da requisição. O token só identifica: a `SessaoGuard` lê a sessão
no banco e grava no contexto a escola, o ano letivo e o papel, e o repository lê de lá com `requireEscolaId()`.
Nunca de parâmetro do cliente. Toda tabela de domínio tem `escolaId`;
as que variam por período têm `anoLetivoId`. Id é UUID. Teste de isolamento acompanha todo
módulo novo. Ver `.claude/rules/10-multitenancy.md`.

**O único alcance entre escolas é o módulo `operacao`** (A0b, painel da operação Turmma), e só
para o operador com sessão (`@OperacaoRoute`). Ele cria rede e escola pelos casos de uso do
`ops:escola`, e lê entre escolas por um só repository, o `PainelRepository`, em que cada método
é `@Unscoped` com a justificativa do painel (regra 10, item 9), devolvendo id, nome e número,
nunca pessoa. As escritas do painel alcançam mais quatro `@Unscoped` dos comandos `ops:*`,
listados com a justificativa em `docs/modelo-de-dados.md` ("Operação Turmma"). Nenhum outro
módulo lê fora da escola do token, e credencial de escola não alcança rota do painel (teste C46). O desenho está na Tech Spec da A0b
(`tasks/prd-apresentacao-painel/techspec.md`, seções 6 e 11).

O F3 acrescentou **um** `@Unscoped` aos comandos `ops:*`: o `ops:suboperador encerrar`, que fecha as ligações de uma
empresa em todas as escolas e devolve só a contagem (`OperacaoPrivacidadeRepository.encerrarLigacoes`). O `ops:privacidade`
(tarefa 19.0) não ganhou nenhum: abre o contexto da escola do pedido e lê só contagens, pelo repository de contagens e
pelos leitores que a escola já usa (`docs/modelo-de-dados.md`, "A leitura da operação").

## Autenticação e identidade

- **Coordenador, professor, responsável:** e-mail + senha. Segundo fator para coordenador.
- **Aluno:** escola + matrícula + senha. Sem e-mail, sem telefone.
- **Conta da escola (D48):** onde a escola tem Google Workspace ou Microsoft, professor e
  aluno entram com essa conta, por adaptador opcional (regra 00, item 7). Guardamos só o
  identificador opaco da conta; e-mail e foto do aluno são descartados antes de gravar.
  Importação de turmas e vínculos do Classroom pelo mesmo adaptador.
- **Entrada no sistema:** coordenador cria séries e turmas, sobe a lista de nomes, importa
  grade e calendário e aloca professor × turma × disciplina → professor entra por link de
  convite e **confirma** o vínculo → aluno entra pela conta da escola ou pelo link da sala,
  reivindica o próprio nome e **o professor aprova**. Só depois da aprovação o aluno define
  senha e existe de verdade. Vínculo não confirmado não dá acesso a aluno.
- Um usuário pode ter vínculo em mais de uma escola; o token carrega a escola ativa.
- Convite é token único, com validade curta, uso único e revogável.
- **O `SalaModule` é global desde a 14.0 (acesso-e-convites), e exporta uma só coisa: a porta `SALA_PARA_A_CONTA`.** O
  controller do login pela conta da escola vive no `sessao`, que não importa o `sala`; a porta (interface no `sessao`,
  implementada no `sala` sobre o `AcessoDaSala`) é o que atravessa. Repository, service ou contador da sala **não** se
  exportam por esse caminho: acoplamento implícito entre módulos globais é o que a regra 00 (item 1) e a regra 10 (item 3)
  proíbem. Quem precisar de outra peça da sala no `sessao` cria outra porta, com a interface no `sessao`.
- **O `SessaoModule` é global desde a A0**, como o `DatabaseModule` e o `RateLimitModule`. Ele exporta o
  semáforo do hash de senha, o hash, o contador de tentativas e o cliente do Redis de fila do login
  (as classes moram em `apps/api/src/credencial/` desde a X5),
  e o `OperacaoModule` (a entrada, o convite e o segundo fator do operador Turmma) recebe a **mesma
  instância**: o teto do semáforo é o das threads do processo, e dois semáforos dobrariam o argon2
  que a instância aceita ao mesmo tempo; o contador é um só, com o prefixo `login-op` separando as
  contas do operador das da escola, e o seguro em memória dele, com o Redis fora, vale para as duas.
  Montar outro `SessaoModule` na operação criaria a segunda instância de cada peça sem ninguém ver.
- **As rotas de entrada da operação contam por IP num balde próprio** (`rl:ip:op`, A0b), com o teto
  do limite anônimo: a rede de uma escola, que sai por um IP só, não recusa nem rebaixa o operador
  que está nela, e as tentativas contra a entrada do operador não gastam o limite dos alunos.

## Assíncrono

Nada demorado em request. São cinco filas: `interativa` (o turno do Tutor), `ferramenta` (a ferramenta, a proposta e o
artefato, com o professor esperando), `normal` e `lote`, uma por prioridade, e `pdf`, que isola o trabalho de CPU e de
memória da leitura de PDF. A `ferramenta` tem **vaga própria por escola** (4, contra as 10 da `interativa`): a ferramenta
longa de uma escola nunca ocupa a vaga do Tutor dela, nem o contrário (reengenharia-continuacao, 3.0). O `JobExecutor`, que corta o prazo e toma e libera a vaga, mora em
`packages/core/src/jobs/`, para o worker e a API o usarem. O trabalho se distingue pelo **tipo** do job (`retencao.expurgar-escola`,
`titular.montar-arquivo`…), não por uma fila própria; a `pdf` só tem o `material.extrair-pdf`.
Cada escola tem um limite de concorrência (`EscolaConcurrencyLimiter`), e o lote não urgente roda fora do horário letivo. No
compose, o `worker-interativo` atende `interativa` e `normal`, o `worker-lote` atende `lote` e o `worker-pdf` atende `pdf`, um PDF
por vez; o `worker-ia` atende as filas da IA (`interativa`, `ferramenta` e `normal` do `ia.executar`).

**A extração do PDF é do worker** (ingestao-do-material, tarefa 1.0): o envio da API guarda o PDF no storage privado e grava,
na mesma transação da linha do material, o job `material.extrair-pdf` (chave de idempotência = id do material); o worker lê o
objeto, extrai o texto por página, grava os trechos e o estado numa transação só e **só depois do commit** apaga o objeto. A
transição `processando → pronto|falhou` só pega o material `processando` e não excluído, e é ela que faz o job repetido e o job
que chega depois da exclusão saírem sem efeito (D49).

**A IA é do `worker-ia`** (reengenharia-continuacao, 5.0, a 47.0): o `ExecucaoScheduler` responde 202 depois de gravar, numa só
transação, a execução `pendente` e o job `ia.executar` (chave de idempotência = id da execução, só o `execucaoId` no payload). O
`main-worker`, de `apps/api/src/main-worker.ts` (a imagem da API com outro comando, sem porta e sem controller), consome as filas
`interativa`, `ferramenta` e `normal` do executor `api`, dentro do contexto da escola da linha, e é o único processo com o
`LLM_PROVIDER`. O `ExecucaoProcessor` passa a execução de `pendente` a `rodando` e a `concluida` ou `falhou` por `update` condicional, com
o prazo único do perfil passado como `pedido.sinal`, e não segura conexão do banco durante a chamada ao modelo. O desligamento do worker
aborta e não grava (o job volta); só o prazo vira `IA_TEMPO_ESGOTADO`. **A reentrega e a varredura (6.0):** o job entregue de novo que acha a
execução `rodando` a encerra com `EXECUCAO_INTERROMPIDA`, sem modelo e sem troca (`update … where estado = 'rodando'`, e quem encerra é quem grava a linha), e a
varredura do `main-worker`, a cada 60 s e em lotes de 200, encerra a `rodando` iniciada há mais de 300 s (2 × o `prazoMs` do job) e a `pendente` sem job vivo
(`not exists` em `job_registro`, da mesma escola, pelo `job_registro_pendentes_idx`; sem ler o Redis). Toda `rodando` encerrada deixa, **na mesma transação**, uma linha
estimada em `consumo_ia` **por destino possível** (o principal e, se a tarefa tem aprovação para o provedor da reserva configurada, a reserva), cada uma com os dois tetos da tarefa ao preço do modelo do destino, o envio dele e `aluno_id` nulo: o custo e o destino a mais, nunca a menos (D14).

No F3, o expurgo noturno (`retencao.expurgar-escola`, um job por escola, à 1h) e a eliminação do titular (`titular.eliminar`,
que o expurgo enfileira quando o prazo de 7 dias vence) são lote não urgente; a montagem do arquivo do titular
(`titular.montar-arquivo`) é da fila normal. O cenário de carga "justiça entre escolas" prova, com 1 milhão de linhas
vencidas e uma troca de nome na escola A, que nada disso atrasa o interativo da B nem o turno do Tutor dela (pela rota, com o
adaptador falso de latência simulada) e que nenhum statement chega a 1,5 s nem é cancelado pelo `statement_timeout` de 2 s
(`docs/infra.md`, seção 10).

No F2, a planilha da coordenação (`POST /v1/importacoes/:tipo`) responde 202 e enfileira `estrutura.gravar-planilha`, da fila
`normal`, com só o id da importação no payload. O job lê a importação pela escola da linha do outbox e grava em três passos: o
(3) é uma transação curta (`lock_timeout` de 1 s, `statement_timeout` de 1,5 s) que trava a importação, depois o ano letivo, e
só então escreve. Trava esgotada repete com espera crescente; na última tentativa a importação sai `falhou`.

No acesso-e-convites (F2c), o e-mail do convite sai pelo job `email.enviar-convite`, também da fila `normal`, com só o id do convite no payload
(a escola é a da linha do outbox, nunca a do payload). O job reserva a linha do convite num `update` só, manda a mensagem pela porta
`EmailSender` (SMTP em produção, o Mailpit no compose, o falso no teste) **fora de qualquer transação**, com o prazo de 10 s, e grava o
desfecho só se a linha ainda tem a reserva dele: o convite revogado no meio do caminho fica `cancelado`, e o `enviado` que chega tarde não o
sobrescreve. A recusa do servidor (5xx) fecha o envio como `falhou`; o pedido de tentar depois (4xx) ou a queda devolve a linha a `na_fila` e o
job repete, até a quinta tentativa. O token e o endereço ficam cifrados (AES-256-GCM, o id do convite como dado autenticado) só enquanto o envio
espera, e o `retencao.expurgar-escola` fecha como `falhou` o que passa de 24 h parado.

A entrega é **pelo menos uma vez** (D49): o job nasce no Postgres, o despachante publica no
BullMQ quando a escola tem vaga, e a reconciliação republica o que o Redis perdeu. Por isso
todo processador recebe chave de idempotência e precisa tolerar reexecução sem duplicar
efeito, principalmente chamada de IA paga e aviso.

## Carga e operação

Cada escola entra com centenas de usuários, concentrados no horário de aula e atrás de um
único IP. O modelo de carga, a topologia, os limites, a meta de disponibilidade e o portão
da primeira escola real estão em `docs/infra.md` e na regra 80.

### O pulso da API e o tempo da prova online

A queda do nosso sistema não é tempo do aluno (regra 80, item 6). Cada instância **HTTP** da API (o worker e o realtime não pulsam: podem estar de pé com a API fora) grava, a cada 10 s,
que está de pé: uma instrução só sobre a linha única de `pulso_da_api`, com o `now()` do banco, em **conexão própria** que reconecta (`apps/api/src/atividade/pulso/`). A lacuna entre dois pulsos
**acima de 30 s** vira uma linha de `indisponibilidade`, na mesma instrução, e o limite de cada tentativa soma de volta a parte dela que cai dentro da prova (`limiteDaTentativa`, em `packages/shared`,
por ponto fixo). A queda que ainda não terminou conta também: do último pulso até agora.

A instância sobe com o **primeiro pulso antes de abrir a porta** (`ouvirDepoisDoPrimeiroPulso`, no `main.ts`), e a que **não pulsa há mais de 30 s recusa as rotas de prova com 503** (`RotasDeProvaGuard`):
sem o pulso gravado a queda dela não entraria na conta, e cobrar a prova de quem a API não deixou responder é o que a regra proíbe. Só as rotas de prova recusam; o resto da API segue. O alerta
"Pulso da API parado" avisa quando uma instância está de pé e não pulsa (`api.pulso.idade_s`, por instância). As duas tabelas são fatos globais, sem escola e sem pessoa
(`docs/modelo-de-dados.md`, item 1); a `indisponibilidade` sai aos 13 meses, pelo `sistema.expurgar-acesso`.

### O PDF dos cadernos da prova no papel: síncrono enquanto couber

**É o desvio declarado das regras 00 (item 4) e 80 (item 3)** (prova-no-papel, 4.0; Tech Spec §7c e §11): `GET /v1/atividades-aplicadas/:id/papel/cadernos.pdf` gera o PDF **dentro da requisição**, e não num job da fila. A regra manda para a fila o que passa de dois segundos
com dado real de uma escola grande, e a medida diz que este não passa: dois PDFs de 45 alunos ao mesmo tempo, de uma prova de 20 questões (o máximo, `MAXIMO_DE_QUESTOES_POR_ATIVIDADE`) com duas versões e embaralhamento, levaram 548 e 562 ms cada um, e o maior atraso do event loop foi de 16 ms (WSL2, 29/11/2026; na segunda rodada, 564 e 586 ms e 13 ms). Um PDF em job seria a fila, o armazenamento do arquivo (que tem nome de aluno e o
código da folha) e a retirada dele, três peças a mais para um download que a professora quer na hora, e na manhã de segunda (7h20, a turma inteira imprime). Por isso o PDF fica na requisição **enquanto couber**: acima de 2 s por PDF ou de 100 ms de atraso do event loop na medida, ele vira job, e a Tech Spec §7 reabre.

O que mantém a regra 80 enquanto o PDF é síncrono:

- **O gerador cede o event loop** com `setImmediate` entre um aluno e o seguinte (`cadernos-em-pdf.ts`); o pior trecho sem ceder entra na métrica `prova_papel.pdf.atraso_event_loop`.
- **Três limites, nesta ordem** (`limite-do-pdf.ts`): a instância (um contador do processo, porque protege a CPU dele, e a outra instância tem a sua; 2, configurável na montagem), o usuário (`rl:pdf:u:{usuarioId}`, 1) e a escola (`rl:pdf:e:{escolaId}`, 3). Usuário e escola são `SchoolSemaphore`
  no Redis de cache, com token e validade de 60 s: o processo que morre no meio do PDF não prende a escola. A recusa devolve na hora as vagas já tomadas, e o `finally` de quem as tomou solta as três (a segunda soltura não faz nada). Recusado, o professor recebe `429 PDF_OCUPADO`
  com o `Retry-After` e o motivo (`instancia`, `usuario` ou `escola`), e nada foi lido do banco.
- **A folha das discursivas** (`GET …/papel/discursivas.pdf`, assistente-e-papel-na-discursiva, 5.0) é o segundo PDF, pela mesma porta: os mesmos três limites e a mesma vaga por usuário, escola e instância. É uma cópia por aplicação, sem nome, e o gerador (`discursivas-em-pdf.ts`) cede antes de cada discursiva. Medida no teto (20 discursivas com rubrica 6 × 6 e limite de 1.500 caracteres, 140 páginas): 308 ms, com 30 ms no pior trecho (13/12/2026).
- **Medida, não palpite**: `prova_papel.pdf.duracao`, `prova_papel.pdf.atraso_event_loop` e `prova_papel.pdf.recusa` (por motivo) têm painel (`infra/grafana/paineis/fundacao.json`), com `escola_id` e `documento` (`cadernos` ou `discursivas`).
- **A leitura da folha** (`PUT …/papel/leituras/:codigo`, prova-no-papel 5.0) conta `prova_papel.leitura` por resultado (`gravada`, `repetida`, `substituida`, `diferente`, `recusada`), com `escola_id` e `resultado` e mais nada: nunca o código, a aplicação, o aluno nem o professor. Tem painel na linha "Leitura da folha da prova no papel" e nenhum alerta. A leitura é uma transação curta: trava a aplicação em `for share` e a folha em `for update`, nessa ordem, e grava no máximo uma tentativa e as respostas de uma prova.

## Tempo real (modo sala)

O professor vê a turma usando o tutor ao vivo: quem está travado, quem pediu resposta
pronta, quais dúvidas se repetem. WebSocket com sala por turma, autorizada pelo vínculo do
professor. Fora da aula, modo casa: registro e resumo, sem tempo real.

**Hoje** o `apps/realtime` só tem o canal `/sistema`.
A sala por turma é do F10 (`modo-sala-tempo-real`).

Sinal é derivado de evento, não de vigilância: o professor vê **uso e dificuldade**, não
uma janela permanente sobre o comportamento do aluno.

## Camada de IA

```
Serviço de domínio → ExecucaoScheduler → LLMGateway (gateway: orçamento, suspensão, prazo, validação da saída)
                                              → LLMProvider (porta)
                                                  ├── FakeAdapter          testes e carga, custo zero (padrão)
                                                  └── OpenAICompatAdapter   produção, e o modelo local no
                                                                              desenvolvimento (llama-server)
```

Não há adaptador Ollama próprio: o modelo local fala o protocolo OpenAI-compatível e usa o mesmo adaptador. As tarefas
ficam em `packages/core/src/ia/tasks/`, com os prompts versionados em `ia/prompts/`.

A política da D55 mora fora delas, em `packages/core/src/conformidade/` (`d55.ts`), em funções puras: o que é pedido de nota
ou de julgamento de texto de aluno, a recusa fixa, o que dos turnos anteriores pode ir ao modelo e a conferência da saída. A
tarefa importa dali, e a política não importa a tarefa nem o gateway (`tools/guardas/camadas.cjs`). Para a guarda da
discursiva (`tools/guardas/discursiva-fora-da-ia.ts`), `conformidade/` conta como IA.

Roteamento por perfil: `rapido`, `padrao`, `complexo`, `visao`. O perfil é declarado pelo
caso de uso; o modelo concreto é configuração.

**Orçamento de tokens** por aluno, por turma e por escola é obrigatório, com corte suave e
aviso ao coordenador antes do limite. O tutor tem pacote mensal por turma e freio diário por
aluno (D38). Teto de R$ 5 por aluno na particular (D39); na rede, derivado do contrato
(D41). Tudo é configuração, nunca constante. O tutor gasta muito mais que geração de prova — a margem do
R$ 30/aluno depende de medir isso desde a primeira chamada.

**Limite da execução** (agentes, 8.0): além do orçamento, toda tarefa declara `limiteDaExecucao = { passos, custoMicros }`, e o gateway
confere, antes de cada chamada que sai, se o passo cabe no que a execução já gastou (lido de `consumo_ia`) mais o que gastou na volta
mais o pior caso do passo, ao preço do modelo que o recebe. Não cabendo, a chamada não sai e o pedido termina em `LIMITE_DA_EXECUCAO`.
Isto **desvia da regra 30, item 8**: o limite é constante por tarefa, escrito em código, e não configuração por escola ou rede. É de
propósito: ele protege contra defeito (uma repetição que não para, um laço de correção), e quem o aumentasse por escola desligaria a
proteção justo onde a fatura é maior. O orçamento de tokens segue configurável. Os valores partem de preços-teto que não são de
provedor (R$ 2 e R$ 8 por milhão no `rapido`, R$ 10 e R$ 40 nos outros), a rever com a F5c.

Guardrails: escopo de assunto por turma aplicado no servidor, detecção de pedido de
resposta pronta, filtro de conteúdo, recusa testada e não apenas pedida no prompt.

## Ingestão

Ver `docs/ingestao.md`. Pipeline único, adaptador por fonte, rastreabilidade até a página.

## Frontend

SPA com wouter nas rotas e TanStack Query para o estado de servidor (`queryOptions` por assunto). Os tipos e
esquemas vêm de `packages/shared`, e a resposta da API é validada na leitura. O access token fica só em memória, e
a sessão volta pelo cookie. Alvo de desempenho: o computador de escola, que é fraco, com o Chromebook de entrada como
referência, e o celular em rede móvel. Toda tela é responsiva desde a primeira versão (D51).

Lista longa é paginada na API, por cursor. A virtualização ainda não existe (`components/ui/Table.tsx` não pagina nem
virtualiza) e entra quando uma tela precisar mostrar centenas de linhas. O bundle tem teto no `.size-limit.json`, e
nada assume máquina boa.

**O leitor da folha de prova no papel é o desvio declarado do teto** (prova-no-papel, 14.0; Tech Spec §11, regra 50 item 1).
Ele roda num Web Worker (`leitor-folha-*.js`), carregado só por `import()` quando o professor abre a tela de leitura, e nunca
entra no primeiro carregamento (o teto de 150 kB do teste do build continua valendo para a entrada). O arquivo tem teto
próprio de 40 kB em brotli, e não o das outras áreas, porque o `jsqr` 1.4.0 sozinho pesa 26,6 kB e o leitor (cinza, limiar
local, marcas de canto, homografia e bolinhas) fecha em uns 30 kB. O worker não importa valor de `@educa/shared` (o `zod` o
levaria a 51 kB): a geometria da folha vai na mensagem. `apps/web/chunk-names.ts` dá o nome (`nomeDoWorker`), e o teste do build
(`apps/web/chunk-names.test.ts`) confere que o arquivo existe, cabe nos 40 kB e fica fora da entrada.

## Observabilidade sem exposição

Log estruturado com `escolaId` e `usuarioId`. **Nunca nome, resposta, nota ou conversa.**
Métrica de custo de IA por escola, por perfil e por aluno. Alerta de falha em série de
agente. Auditoria de leitura de dado de aluno, exportação, alteração de nota e de permissão.
