import type { Meter } from '@opentelemetry/api'
import type { Redis } from 'ioredis'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { monitorEventLoopDelay } from 'node:perf_hooks'
import type { DatabasePool } from '../db/pool.js'

/**
 * Nome de toda métrica do sistema (Tech Spec, seção 5, "Observação local"). O painel
 * (`infra/grafana/paineis/`) e os alertas (13.0) leem estes nomes, já traduzidos pelo Prometheus:
 * ponto vira sublinhado, contador ganha `_total`, e unidade em segundos ganha `_seconds`.
 *
 * Métrica só leva id e rótulo de estrutura (regra 20, item 9). Nenhuma leva usuário nem IP, e só as de job e as três de
 * login da seção 7c da identidade levam escola (`METRICS_WITH_ESCOLA`).
 */
export const METRICS = {
  /** Histograma, em segundos, por rota template, método e status. */
  duracaoHttp: 'http.server.request.duration',
  /** Há quantos segundos o job mais antigo que ainda não começou espera, por fila e escola. Sem unidade declarada: o nome já a traz. */
  esperaMaisAntiga: 'job.espera_mais_antiga_s',
  /** Quantos jobs ainda não começaram, por fila e escola, com teto na contagem. */
  pendentes: 'job.pendentes',
  /**
   * Quantos jobs de cada `tipo` terminaram `falhou` e ainda estão em `job_registro` (44.0), com teto na contagem. Só o tipo:
   * nunca a escola, o `dados` nem o código da falha. A série some quando o expurgo leva a última linha do tipo (30 dias; o
   * `titular.*` fica até a ação do operador). O alerta "Job que falhou de vez" dispara com qualquer valor acima de zero.
   */
  falhos: 'job.falhos',
  /** Quantas vezes um job chegou ao worker sem vaga e voltou a esperar, por fila e escola. */
  aguardandoVaga: 'job.aguardando_vaga',
  /** Vagas tomadas agora, por fila e escola. */
  vagasEmUso: 'fila.vagas_em_uso',
  /** Jobs que o BullMQ devolveu à espera por lock vencido (worker morto ou event loop travado), por fila. */
  jobsStalled: 'fila.jobs_stalled',
  /** Conexões abertas nesta instância do realtime. */
  conexoesRealtime: 'realtime.conexoes',
  /**
   * Há quantos segundos esta instância da API pulsou com sucesso (avaliacao-e-correcao, 2.0; Tech Spec §5.7 e §7c). Sem rótulo: a série é por instância (`instance`), e o alerta
   * "Pulso da API parado" olha cada uma sozinha, para a que ficou sem pulsar não se esconder atrás da que pulsa. Sem unidade declarada: o nome já a traz.
   */
  idadeDoPulso: 'api.pulso.idade_s',
  /** Conexões do pool emprestadas agora. */
  poolEmUso: 'db.pool.em_uso',
  /** Conexões que o pool jogou fora: erro de conexão, sessão suja, conexão ociosa derrubada. */
  conexoesDescartadas: 'db.pool.conexoes_descartadas',
  /** 1 se o cliente do Redis está pronto, 0 se não, por instância de Redis (`fila`, `cache`). */
  redisDisponivel: 'redis.disponivel',
  /** Proporção das requisições limitadas pelo seguro em memória na janela recente, de 0 a 1. */
  seguroAtivo: 'limite.seguro_ativo',
  /**
   * Tentativas de login respondidas com `CONTA_SEGURADA` (senha errada repetida), sem rótulo. A conta da equipe é
   * global, mas a do aluno é da escola (`escola_id|matricula`, 11.0): a métrica não leva escola porque a série por
   * escola das falhas é `login.falhas`, e esta só diz quantas contas estão sendo seguradas no sistema.
   */
  contaSegurada: 'login.conta_segurada',
  /**
   * Logins por e-mail ou matrícula que falharam (`NAO_AUTENTICADO` ou `CONTA_SEGURADA`), por `escola_id`: a escola do
   * endereço (matrícula), `equipe` (e-mail) ou `desconhecida` (endereço que não existe). Não conta o 503 do semáforo,
   * que é atraso e não falha.
   */
  falhasDeLogin: 'login.falhas',
  /**
   * 1 enquanto esta instância rebaixou, no último minuto, tentativas de um IP com mais falhas que o limiar naquela escola
   * (tarefa 15.0), por `escola_id`; 0 depois, até a série ser esquecida. Nunca o IP.
   */
  prioridadeRebaixada: 'login.prioridade_rebaixada',
  /** Tentativas de login por e-mail rebaixadas por passar do limite por IP da rota, sem rótulo: o IP nunca vira rótulo. */
  limiteEmailIp: 'login.limite_email_ip',
  /**
   * Tentativas de login (matrícula ou e-mail) rebaixadas por passar do limite por IP das rotas de login (`rl:ip-login`,
   * 15.0), sem o cookie de dispositivo da conta, sem rótulo (16.5): o IP nunca vira rótulo, e a escola que sofre aparece
   * em `login.hash_espera`.
   */
  rebaixadoPorIp: 'login.rebaixado_ip',
  /**
   * Retornos do login pela conta Google ou Microsoft da escola, por `resultado`: `entrou`, `recusado` (domínio, tenant
   * ou ligação que não valem, a mesma recusa para todos), `conta_provada` (14.0: a conta da escola do aluno que pede o nome, sem ligar ninguém), `ligacao_ligada`, `ligacao_conflito` e `ligacao_recusada` (15.0: o aluno que liga a conta em "Eu") e `provedor` (erro, prazo ou cookie do início ausente). Sem
   * escola e sem motivo mais fino: o motivo fino diria, a quem lê o painel, qual conta existe.
   */
  loginExterno: 'login.externo',
  /**
   * Histograma, em segundos, de cada login por e-mail ou matrícula, do pedido à resposta, por `metodo` (`email`,
   * `matricula`). Conta toda resposta: entrou, senha errada, conta segurada e o 503 do semáforo do hash.
   */
  duracaoDoLogin: 'login.duracao',
  /**
   * Histograma, em segundos, de quanto o login esperou a vez no semáforo do hash de senha, por `escola_id`: a escola do
   * endereço (matrícula), `equipe` (todo login por e-mail) ou `desconhecida` (endereço que não existe). Nunca usuário,
   * matrícula nem IP.
   */
  esperaPeloHash: 'login.hash_espera',
  /** Logins que esperaram mais que o prazo pela vez no semáforo do hash e saíram com 503, sem rótulo. */
  hashRecusado: 'login.hash_recusado',
  /**
   * Renovações de sessão pelo cookie, por `resultado`: `ok`, `ja_renovado` (409 de duas abas), `resposta_perdida`
   * (o anterior voltou sem o atual ter sido usado), `reuso` (família encerrada) e `recusada` (cookie que não vale).
   */
  renovacaoDeSessao: 'sessao.renovacao',
  /** Gravações de atividade que falharam depois de a resposta sair: a sessão só vence pela tolerância. */
  atividadeFalha: 'sessao.atividade_falha',
  /**
   * Vezes em que a gravação da linha da própria sessão, disparada pelo `GET /v1/eu` por haver data de outra escola da mesma
   * conta, falhou (telas do aluno, tarefa 1.0). O que se grava é `now()`, nunca a data emprestada. Sem rótulo: nem escola nem
   * pessoa. A resposta sai do mesmo jeito, com a data lida.
   */
  introducaoFalha: 'eu.introducao_falha',
  /**
   * Entradas do operador Turmma que falharam em `/v1/operacao/sessao/email` (`NAO_AUTENTICADO` ou `CONTA_SEGURADA`), sem
   * rótulo: a contagem de `entrada_falha` por minuto da Tech Spec da A0 (seção 7c). Separada de `login.falhas`, para o
   * painel das escolas não contar a nossa equipe.
   */
  entradaFalhaDaOperacao: 'operacao.entrada_falha',
  /**
   * Gravações de uso que a consolidação noturna pulou para não parar as outras escolas, por `origem` (`contador`,
   * `storage`) e `causa` (`escola_inexistente`, `valor_invalido`, `erro_de_storage`). Sem escola: o id vai no log
   * `uso.escola_ignorada`, e a escola eliminada não abre série.
   */
  escolaIgnoradaNoUso: 'uso.escola_ignorada',
  /**
   * Pedidos de `salas/reivindicar` (A1, tarefa 7.0), por `resultado`: `enviado` (pedido novo), `reenvio` (a chave já
   * gravada), `recusada`, `limite` (o nome travado), `sem_acesso` (link ou código que não vale), `conta_invalida` (14.0: o pedido sem senha
   * cujo cookie da conta não vale), `indisponivel` (o 503 do semáforo) e `erro`. Sem escola: a série por escola seria a contagem pública de quem entrou, e o id vai só no log.
   */
  reivindicacaoNaSala: 'sala.reivindicacao',
  /**
   * Vezes que um limite da sala segurou um pedido (A1, tarefa 7.0; Tech Spec da A1, 7c), por `tipo`: `escola` (a espera
   * de 1 s do código errado demais), `nome` (o `LIMITE_EXCEDIDO` do nome travado) e `turma` (o hash rebaixado). Sem
   * escola (`METRICS_WITH_ESCOLA` é fechada): a escola vai no log `sala.limite_atingido`, uma linha por escola e janela.
   */
  limiteDaSala: 'sala.limite_atingido',
  /** Histograma, em segundos, da leitura de sessão da `SessaoGuard`, uma por requisição autenticada. */
  leituraDeSessao: 'sessao.leitura.duracao',
  /** p99 do atraso do event loop no intervalo, em segundos. */
  atrasoEventLoop: 'nodejs.eventloop.delay.p99',
  /**
   * Noites seguidas, de ontem para trás, em que o expurgo da escola não terminou todas as categorias (F3, tarefa 3.0),
   * por `escola_id`, de 0 a 2: medida pelo worker-lote a partir de `expurgo_execucao`. Só a escola que já rodou o
   * expurgo tem série. O alerta "Expurgo incompleto por duas noites numa escola" dispara em 2.
   */
  noitesIncompletasDoExpurgo: 'expurgo.noites_incompletas',
  /**
   * Horas desde que a Turmma soube do incidente mais antigo da escola ainda sem confirmação de recebimento (F3, tarefa 9.0), por
   * `escola_id`: medida pelo worker-lote a partir de `incidente_escola`. Só a escola com incidente sem confirmação tem série; ao
   * confirmar, a série some. O alerta "Incidente sem confirmação em 24 h" dispara acima de 24.
   */
  horasDoIncidenteSemConfirmacao: 'incidente.horas_sem_confirmacao',
  /**
   * Horas que o pedido de acesso mais antigo da escola espera `em_preparacao` (F3, tarefa 13.0), por `escola_id`: medida pelo
   * worker-lote a partir de `pedido_titular`. Só a escola com pedido em preparação tem série; ao ficar `pronto`, a série some.
   * O alerta "Arquivo do titular em preparação há mais de 2 h" dispara acima de 2.
   */
  horasDoArquivoEmPreparacao: 'arquivo.horas_em_preparacao',
  /**
   * Horas desde que o pedido de eliminação `agendado` mais antigo da escola venceu (`eliminar_em`, F3, tarefa 15.0), por
   * `escola_id`: medida pelo worker-lote a partir de `pedido_titular`. Só a escola com eliminação vencida e ainda `agendada`
   * tem série; ao concluir, a série some. O prazo dos 7 dias não conta, e a interrupção pela janela letiva cabe nas 48 h. O
   * alerta "Eliminação do titular agendada há mais de 48 h do prazo" dispara acima de 48.
   */
  horasDaEliminacaoVencida: 'eliminacao.horas_vencida',
  /**
   * Execuções do job `estrutura.gravar-planilha` (F2, tarefa 4.0), por `resultado`: `concluida`,
   * `desatualizada`, `ignorada` (a importação já não estava `na_fila`: outra execução a fechou), `nova_tentativa` (trava ou
   * deadlock no passo 3, a fila repete) e `falhou`. Sem escola: a escola vai no log do job. O alerta "importação `falhou` acima
   * de 20% em 1 h" lê esta série.
   */
  importacaoPorResultado: 'importacao.job',
  /**
   * Minutos desde que a importação de planilha `na_fila` mais antiga da escola foi gravada (F2, tarefa 5.0), por `escola_id`: medida
   * pelo worker-lote a partir de `importacao_planilha`. Só a escola com importação na fila tem série; ao terminar, a série some. O
   * alerta "Importação de planilha parada na fila" dispara acima de 30.
   */
  minutosDaImportacaoNaFila: 'importacao.minutos_na_fila',
  /** Histograma, em segundos, do passo (3) do job da planilha (a transação com as travas e a escrita). O alerta dispara acima de 1 s. */
  duracaoDoPasso3DaImportacao: 'importacao.passo3.duracao',
  /**
   * Execuções do job `email.enviar-convite` (acesso-e-convites, tarefa 2.0), por `resultado`: `enviado`, `falhou` (a recusa do servidor,
   * a última tentativa do 4xx, a cifra que não decifra), `nova_tentativa` (o 4xx ou a queda que a fila repete), `reserva_perdida` (o
   * desfecho não gravou: a revogação ou outro processo ficou com a linha) e `ignorado` (o envio já tinha terminado, ou o convite não é da
   * escola). Sem escola nem convite: a escola vai no log do job. O alerta "E-mail com falha acima de 20% em 1 h" lê esta série.
   */
  emailPorResultado: 'email.envio',
  /** Vezes que um job de e-mail foi adiado sem gastar tentativa, por `motivo`: `limite` (o `EMAIL_POR_MINUTO`), `redis` e `reserva_alheia`. */
  emailAdiado: 'email.adiado',
  /**
   * Senhas provisórias de aluno geradas (acesso-e-convites, tarefa 9.0; RF13), por `escola_id`: um contador somado depois do commit da geração. É o sinal de que uma
   * escola está usando o recurso em volume, ou de que alguém está tentando esgotar a cota de 60 por hora. Nenhum rótulo além da escola: nunca o aluno, quem gerou nem o papel.
   */
  senhaProvisoriaGerada: 'senha_provisoria.gerada',
  /**
   * Execuções do job `material.extrair-pdf` (ingestao-do-material, tarefa 1.0), por `resultado`: `pronto`, `falhou` (a falha definitiva: `sem_texto`,
   * `arquivo_invalido`, a última tentativa), `arquivo_ausente` (o objeto não estava no storage de um material `processando`, à parte da falha da extração:
   * é o sinal de um objeto perdido), `sem_efeito` (o material já não era `processando`: excluído, ou extraído por outro job) e `nova_tentativa`. Sem escola
   * e sem material: o id vai no log.
   */
  extracaoDoMaterial: 'material.extracao',
  /** Histograma, em segundos, de cada execução do job `material.extrair-pdf`, por `resultado` (os mesmos valores): da leitura da linha ao fim do apagar. */
  duracaoDaExtracaoDoMaterial: 'material.extracao.duracao',
  /**
   * Perguntas do Tutor recusadas com `SEM_MATERIAL_DA_SERIE` (ingestao-do-material, tarefa 9.0; RF8), por `turma_id`: é a contagem que mostra uma turma sem Tutor útil. Conta a recusa do `POST` **e** a da conferência depois do `202` (o material saiu do alcance entre as duas): uma pergunta já aceita pode entrar na conta. O único rótulo é a turma
   * (nunca o aluno, a escola nem o texto da pergunta), e por isso não entra em `METRICS_WITH_ESCOLA`.
   */
  tutorRecusadoSemMaterial: 'tutor.recusa_sem_material',
  /**
   * Histograma, em segundos, de cada conferência da trava do Tutor por prova (avaliacao-e-correcao, 7.0; Tech Spec §5.10), por `escola_id`: a consulta das avaliativas abertas da turma
   * e, quando há prova com janela, a das extensões e a das quedas. Roda três vezes por turno (o `POST`, o `preparar` e o `concluir`, os dois últimos no worker), e é gravada também
   * quando a conferência lança. O único rótulo é a escola: nunca o aluno, a turma nem a prova. Sem alerta (decisão da 7.0): quem a lê é o painel, com o p95 por escola.
   */
  duracaoDaTravaDoTutor: 'tutor.trava.duracao',
  /**
   * Pedidos de IA que o gateway recusou com `PEDIDO_ACIMA_DO_TETO` (reengenharia-continuacao, tarefa 4.0), por `tarefa`: o pedido passou pelo
   * esquema da entrada e estourou o `maximoDeTokensDeEntrada` da tarefa. Só guarda de defeito, e o alerta dispara com qualquer valor acima de zero.
   * O único rótulo é a tarefa do catálogo (nunca a escola, a execução, o usuário nem o conteúdo).
   */
  pedidoAcimaDoTeto: 'ia.pedido_acima_do_teto',
  /**
   * Perguntas do Tutor cortadas por esperar mais de 20 s na fila (reengenharia-continuacao, tarefa 7.0; RF5), por `escola_id`: soma uma vez, quando o `update` do corte devolve a linha
   * (o processador e o `GET` disputam o mesmo corte, e só quem o faz conta). É o que separa "uma escola grande" (a vaga dela) de "falta capacidade" (várias escolas). Só a escola no
   * rótulo, como contagem: nunca o aluno, a execução nem o texto.
   */
  esperaEstourada: 'ia.espera_estourada',
  /**
   * Execuções `rodando` encerradas como `EXECUCAO_INTERROMPIDA` (reengenharia-continuacao, tarefa 7.0, vinda da 6.0), por `escola_id` e `origem` (`reentrega`: o job chegou de novo; `varredura`: a de 60 s). São as que
   * deixam a linha estimada em `consumo_ia`; a `pendente` sem job vivo não entra (o modelo nunca foi chamado e não há linha). Só contagem, sem aluno, execução nem texto.
   */
  execucaoInterrompida: 'ia.execucao.interrompida',
  /**
   * Execuções de IA que terminaram `falhou LIMITE_DA_EXECUCAO` (agentes, tarefa 9.0; Tech Spec §5, "Limite", item 4), por `escola_id` e `tarefa`: o passo seguinte não coube nos passos nem no custo que a tarefa declara.
   * Soma **uma vez por execução cortada**, quando o `update` condicional devolve a linha (a entrega que perdeu o `update` não conta). É defeito nosso (prompt, modelo ou preço que mudou), e o alerta da 10.0 dispara no aumento acima de zero.
   * Só a escola e o nome da tarefa no rótulo: nunca a execução, o aluno nem o texto.
   */
  execucaoNoLimite: 'ia.execucao.no_limite',
  /**
   * Quanto a leitura do gasto anterior da execução levou, em segundos (agentes, tarefa 10.0): os passos e o custo já gastos, lidos do banco no caminho de todo pedido de modelo com execução, antes da primeira chamada.
   * Mede a leitura que deu certo e a que falhou; o pedido sem execução não lê nada e não mede. Sem rótulo.
   */
  duracaoDaLeituraDoGasto: 'ia.gasto.leitura_duracao',
  /** As leituras do gasto que falharam (10.0), por `tarefa`: o pedido termina `IA_INDISPONIVEL` sem chamar o modelo. A série de cada tarefa nasce em zero. Sem escola, aluno nem execução. */
  falhasDaLeituraDoGasto: 'ia.gasto.leitura_falhas',
  /**
   * Quanto cada chamada ao provedor de IA levou, em segundos (reengenharia-continuacao, tarefa 10.0; RF8), por `provedor` (o id do provedor contratado, ou a origem do adaptador:
   * `falso`, `openai_compat`), `perfil` e `resultado` (`ok` ou `erro`). Só a chamada ao modelo: a espera pela vaga de tokens e a repetição por saída inválida não entram.
   * Nunca a escola, o aluno, a execução nem o texto.
   */
  duracaoDaChamadaDeIa: 'ia.chamada.duracao',
  /** As chamadas ao provedor que terminaram em erro (10.0), por `provedor`, `perfil` e `codigo` (o da camada de IA: `IA_INDISPONIVEL`, `IA_TEMPO_ESGOTADO`…). Sem escola, aluno nem texto. */
  errosDaChamadaDeIa: 'ia.chamada.erros',
  /**
   * 1 enquanto o disjuntor do modelo e do perfil não está fechado (aberto, ou meio aberto esperando a chamada de teste), 0 fechado (10.0), por `provedor`, `modelo` e `perfil`. É o que o
   * alerta "Provedor de IA fora" lê. Em memória, por réplica: o alerta toma o maior valor por modelo e perfil.
   */
  disjuntorDeIaAberto: 'ia.disjuntor.aberto',
  /**
   * Quantas vezes um pedido desceu um degrau da degradação do gateway (10.0), por `degrau`: `espera` (esperou a vaga de tokens), `modelo_menor` (foi ao menor do perfil) e
   * `indisponivel` (terminou `IA_INDISPONIVEL` por falta de tokens). Cada degrau nasce em zero. Sem escola, aluno nem texto.
   */
  degradacaoDeIa: 'ia.degradacao',
  /**
   * Quanto do **contratado** (`LLM_TOKENS_POR_MINUTO`) o balde geral do modelo já consumiu no minuto, de 0 a 0,8 (10.0), por `modelo`: 0,8 é o balde cheio. É o que o alerta "Tokens acima de 80 %"
   * lê (o balde cheio; o runbook diz que é saturação) e o aviso aos 70 %. Vale a última reserva do minuto; sem reserva há um minuto, a série volta a 0.
   */
  usoDoTetoDeTokens: 'ia.tokens.uso_do_teto',
  /**
   * Quanto o material esperou entre o envio e a classificação da seção, em segundos (classificacao-bncc, tarefa 4.0; Tech Spec §7c, "Métrica"): `classificada_em - material.enviado_em`, uma observação por
   * seção gravada pela execução, por `escola_id`. É o que diz se o lote da noite dá conta do onboarding de uma escola de 300 apostilas. Só a escola no rótulo: nunca o material, a seção, o título nem o código.
   */
  esperaDaClassificacao: 'material.classificacao.espera',
  /**
   * Execuções da classificação do material que não terminaram a noite (classificacao-bncc, tarefa 5.0; Tech Spec §7c, "Alerta"), por `escola_id`: medida pelo worker-lote a partir de `execucao_agente`. Conta a execução
   * `falhou` entre o fecho e a abertura da janela letiva da escola e a `pendente` criada antes do fecho; a `pendente` da própria noite não conta. Só a escola com alguma tem série. O alerta "Classificação do material atrasada"
   * dispara acima de 0.
   */
  execucoesAtrasadasDaClassificacao: 'classificacao.execucoes_atrasadas',
  /**
   * Quantas provas abertas do ano em curso passaram do **fim efetivo** há 5 min ou mais, por `escola_id` (avaliacao-e-correcao, tarefa 6.0; Tech Spec §7c): o `fecha_em` com as extensões da turma e o limite de cada aluno em andamento, com as quedas
   * da API. É a prova que a rotina por minuto deveria ter encerrado; a do aluno estendido não conta até o limite dele. Só a escola com alguma tem série, medida pelo worker-lote. O alerta "Prova vencida ainda aberta" dispara acima de 0.
   */
  provasAbertasAlemDoFim: 'prova.aberta_alem_do_fim',
  /**
   * Quantas habilidades da BNCC o `concluir` da geração anulou por não serem da seção da página citada (classificacao-bncc, tarefa 10.0; Tech Spec §5, "Geração", e §7c, "Métrica"), por `escola_id`: a questão
   * sai sem habilidade (`null`) e o plano sem aquele código. É o que diz se o modelo está escolhendo habilidade fora do trecho que cita. Só a escola no rótulo: nunca o código, a questão, o artefato nem o professor.
   */
  habilidadeAnulada: 'ia.habilidade_anulada',
  /**
   * Quanto do orçamento de IA do mês a escola já gastou (camada-ia, tarefa 4.0; Tech Spec §7c), por `escola_id`: o custo gravado do mês civil de São Paulo sobre valor por aluno × alunos ativos (0,79 = 79%).
   * Medida pelo worker-lote a cada 5 min, de uma soma só com o retrato. É o que os alertas de 80% e de 100% leem. Sem série na escola `sem_orcamento` ou `sem_aluno_ativo`. Só a escola no rótulo.
   */
  usoDoOrcamentoDoMes: 'ia.orcamento.uso_do_mes',
  /**
   * Quanto do **teto de segurança** a escola já gastou no mês (4.0), por `escola_id`: o custo do mês sobre orçamento × teto ÷ 100; acima de 1 o job de lote da escola espera até a virada do mês ou até o
   * teto subir. Da mesma soma de `ia.orcamento.uso_do_mes`, e sem série nas mesmas escolas. É o que o alerta do teto lê.
   */
  usoDoTetoDoOrcamento: 'ia.orcamento.uso_do_teto',
  /**
   * Jobs do lote de IA adiados sem falhar e sem gastar tentativa (4.0), por `motivo`: `janela` (o horário letivo da escola), `provedor` (balde cheio, disjuntor aberto, provedor fora) e `orcamento` (o custo
   * do mês passou do teto de segurança). Sem escola, execução nem valor no rótulo.
   */
  loteAdiado: 'ia.lote.adiado',
  /**
   * 1 enquanto o contrato do provedor de reserva passa na D62 desta instância (`SoberaniaNaSubida` da reserva), 0 enquanto não passa (reserva-e-avaliacao, tarefa 2.0; RF1), por `provedor` (a
   * `IA_RESERVA_PROVEDOR_ID`). **Só existe com reserva configurada**: sem ela a série não é publicada, e o alerta (`noDataState = OK`, sem `absent()`) não dispara. Em memória, por réplica.
   */
  provedorDeReservaConferido: 'ia.provedor_de_reserva.conferido',
  /**
   * Histograma, em segundos, de cada PDF da prova no papel (prova-no-papel, tarefa 4.0; Tech Spec §7c, "Métrica"), do pedido ao último byte, por `escola_id` e `documento` (`cadernos`, com as folhas de resposta; `discursivas`, a folha das discursivas, da
   * assistente-e-papel-na-discursiva, 5.0): com qualquer desfecho, inclusive a falha. Acima de 2 s com 45 alunos o PDF vira job (a triagem da §7c). Nunca o professor, o aluno nem a prova no rótulo.
   */
  duracaoDoPdfDoPapel: 'prova_papel.pdf.duracao',
  /**
   * Histograma, em segundos, do maior trecho em que o gerador do PDF da prova no papel segurou o event loop sem ceder, por `escola_id` e `documento` (4.0): um trecho por aluno nos cadernos e um por discursiva na folha delas, e o gerador cede com `setImmediate`
   * entre eles. Acima de 100 ms o PDF vira job (a triagem da §7c).
   */
  atrasoDoPdfDoPapel: 'prova_papel.pdf.atraso_event_loop',
  /**
   * PDFs da prova no papel recusados com `PDF_OCUPADO` (4.0), por `escola_id`, `documento` e `motivo` (`instancia`, `usuario` ou `escola`: qual limite recusou). Nunca o usuário. O motivo é o que separa "a escola está imprimindo demais" de "falta capacidade na instância".
   */
  recusaDoPdfDoPapel: 'prova_papel.pdf.recusa',
  /**
   * Histograma, em segundos, de cada PDF de artefato exportado (discursiva-e-redacao, tarefa 3.0; Tech Spec §7c, "PDF"), depois de tomadas as vagas, com qualquer desfecho, por `escola_id`. Acima de 2 s ele vira job. Só a escola no rótulo: nunca o professor nem o artefato.
   */
  duracaoDoPdfDoArtefato: 'artefato.pdf.duracao',
  /**
   * Histograma, em segundos, do maior trecho em que o gerador do PDF do artefato segurou o event loop sem ceder, por `escola_id` (3.0): ele cede entre uma discursiva e a anterior. Acima de 100 ms o PDF vira job. Só a escola no rótulo.
   */
  atrasoDoPdfDoArtefato: 'artefato.pdf.atraso_event_loop',
  /**
   * Leituras de folha da prova no papel (`PUT …/papel/leituras/:codigo`, prova-no-papel, tarefa 5.0; Tech Spec §7c, "Métrica"), por `escola_id` e `resultado`: `gravada` (a folha lida pela primeira vez), `repetida` (as mesmas marcas: nada muda), `substituida`
   * (outras marcas, com `substituir`), `diferente` (outras marcas, sem `substituir`: o `409`) e `recusada` (toda leitura que o servidor recusa: folha que não é desta prova, aplicação fora do alcance de quem lê, ou posição que a prova não tem). Conjunto fechado de cinco palavras; nunca o professor, o aluno, a prova nem o código.
   */
  leituraDaFolhaDoPapel: 'prova_papel.leitura',
  /**
   * Histograma, em segundos, do `POST …/atividades-aplicadas/:id/gabarito` inteiro (correcao-e-atencao, 6.0; Tech Spec §7c), com a recorreção de todas as aplicações da atividade, com qualquer desfecho, por `escola_id`. A correção é síncrona: acima de 2 s ela vira job
   * (§10). Só a escola no rótulo: nunca o professor, a atividade nem a turma (D45, D64).
   */
  duracaoDaCorrecaoDoGabarito: 'correcao.gabarito.duracao',
  /**
   * Aplicações em que a correção do gabarito escreveu um lote para revisar (correcao-e-atencao, 6.0; §7c, "as aplicações recorrigidas"), por `escola_id`. É o que explica a duração: a de 30 aplicações não é a de uma. Só a escola no rótulo.
   */
  aplicacoesRecorrigidas: 'correcao.gabarito.recorrigidas',
  /**
   * Envios em conversa do Assistente cuja última mensagem é de outro dia, no calendário de São Paulo
   * (chat-e-ferramentas-professor, 2.0; Tech Spec §7c), por `escola_id`. Diz se guardar várias conversas é usado. Só a
   * escola no rótulo: nunca o professor nem a conversa (D45, D64).
   */
  assistenteConversaReaberta: 'assistente_conversa_reaberta_total',
  /**
   * Mensagens ao Assistente recusadas por passar de 600 caracteres (chat-e-ferramentas-professor, 7.0; Tech Spec §7c), por
   * `escola_id`. Pedido legítimo aparecendo aqui é sinal de rever o limite (PRD §9). Só a escola no rótulo: nunca o
   * professor nem o texto (D45, D64).
   */
  assistenteMensagemLongaRecusada: 'assistente_mensagem_longa_recusada_total',
} as const

/**
 * As únicas métricas que levam `escola_id`, com cardinalidade de uma série por escola: as de job, as de login (Tech Spec da
 * identidade, seção 7c) e as que a lista abaixo traz, cada uma justificada, com a tarefa que a criou, no teste de cardinalidade
 * da observabilidade (`infra/test/metricas.int.test.ts`) e em `metrics.test.ts`. A lista é a fonte: quem acrescenta uma entra
 * nos dois testes, e este comentário não a repete. Nenhuma outra pode levar escola, e nenhuma leva usuário.
 */
export const METRICS_WITH_ESCOLA: readonly string[] = [
  METRICS.esperaMaisAntiga,
  METRICS.pendentes,
  METRICS.aguardandoVaga,
  METRICS.vagasEmUso,
  METRICS.esperaPeloHash,
  METRICS.falhasDeLogin,
  METRICS.prioridadeRebaixada,
  METRICS.noitesIncompletasDoExpurgo,
  METRICS.horasDoIncidenteSemConfirmacao,
  METRICS.horasDoArquivoEmPreparacao,
  METRICS.horasDaEliminacaoVencida,
  METRICS.minutosDaImportacaoNaFila,
  METRICS.senhaProvisoriaGerada,
  METRICS.esperaEstourada,
  METRICS.execucaoInterrompida,
  METRICS.execucaoNoLimite,
  METRICS.esperaDaClassificacao,
  METRICS.execucoesAtrasadasDaClassificacao,
  METRICS.provasAbertasAlemDoFim,
  METRICS.habilidadeAnulada,
  METRICS.usoDoOrcamentoDoMes,
  METRICS.usoDoTetoDoOrcamento,
  METRICS.duracaoDaTravaDoTutor,
  METRICS.duracaoDoPdfDoPapel,
  METRICS.atrasoDoPdfDoPapel,
  METRICS.recusaDoPdfDoPapel,
  METRICS.duracaoDoPdfDoArtefato,
  METRICS.atrasoDoPdfDoArtefato,
  METRICS.leituraDaFolhaDoPapel,
  METRICS.duracaoDaCorrecaoDoGabarito,
  METRICS.aplicacoesRecorrigidas,
  METRICS.assistenteConversaReaberta,
  METRICS.assistenteMensagemLongaRecusada,
]

/** O rótulo da escola nas métricas de job. Rotina do sistema, sem escola, aparece como `sistema`, como na chave da vaga. */
export const ROTULO_ESCOLA = 'escola_id'

/** `http.route` de requisição que não casou com rota nenhuma. Nunca o caminho: ele traria id e explodiria a cardinalidade. */
export const ROTA_NAO_ENCONTRADA = 'nao_encontrada'

const METODOS_HTTP = new Set(['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'])

/** Limites do histograma de duração HTTP, os recomendados pela convenção do OpenTelemetry, em segundos. */
export const LIMITES_DO_HISTOGRAMA_HTTP_S = [0.005, 0.01, 0.025, 0.05, 0.075, 0.1, 0.25, 0.5, 0.75, 1, 2.5, 5, 7.5, 10]

/** O que o Express grava na requisição ao casar a rota. */
interface RequisicaoComRota extends IncomingMessage {
  route?: { path?: unknown }
  baseUrl?: string
}

/**
 * A rota template da requisição (`/v1/sistema/jobs-sinteticos/:id`), como o roteador a casou. Sem rota
 * casada, `ROTA_NAO_ENCONTRADA`: o caminho de verdade (com o id, ou o que alguém digitou) nunca vira rótulo.
 */
export function requestRoute(requisicao: RequisicaoComRota): string {
  const caminho = requisicao.route?.path
  if (typeof caminho !== 'string') return ROTA_NAO_ENCONTRADA
  return `${requisicao.baseUrl ?? ''}${caminho}`
}

/**
 * Middleware que mede `http.server.request.duration` de toda requisição HTTP, com a rota template,
 * o método e o status. Mede no `close` da resposta: aí o roteador já casou a rota, e a requisição
 * recusada pela guarda (401, 429) e a que não casou (404) também contam.
 */
export function httpMetricsMiddleware(medidor: Meter): (requisicao: IncomingMessage, resposta: ServerResponse, proximo: () => void) => void {
  const duracao = medidor.createHistogram(METRICS.duracaoHttp, {
    unit: 's',
    description: 'Duração da requisição HTTP, por rota template',
    advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_HTTP_S },
  })
  return (requisicao, resposta, proximo) => {
    const inicio = performance.now()
    resposta.once('close', () => {
      const metodo = requisicao.method ?? ''
      duracao.record((performance.now() - inicio) / 1_000, {
        'http.request.method': METODOS_HTTP.has(metodo) ? metodo : '_OTHER',
        'http.route': requestRoute(requisicao),
        'http.response.status_code': resposta.statusCode,
      })
    })
    proximo()
  }
}

/** `ia.provedor_de_reserva.conferido{provedor}`: 1 se a reserva passa na D62 desta instância, 0 se não. O chamador só a registra com reserva configurada. */
export function observeProvedorDeReserva(medidor: Meter, provedor: string, conferida: () => boolean): void {
  medidor
    .createObservableGauge(METRICS.provedorDeReservaConferido, { description: '1 se o contrato do provedor de reserva passa na D62 desta instância, 0 se não, por provedor' })
    .addCallback((observador) => observador.observe(conferida() ? 1 : 0, { provedor }))
}

/** Uso do pool do banco: conexões emprestadas agora e conexões descartadas desde o boot. */
export function observeDatabasePool(medidor: Meter, pool: DatabasePool): void {
  medidor
    .createObservableGauge(METRICS.poolEmUso, { description: 'Conexões do pool emprestadas agora' })
    .addCallback((observador) => observador.observe(pool.totalCount - pool.idleCount))
  const descartadas = medidor.createCounter(METRICS.conexoesDescartadas, { description: 'Conexões que o pool descartou' })
  // O pool devolve a conexão com erro para descartá-la (pool.ts: erro de conexão, sessão suja).
  pool.on('release', (erro: Error | undefined) => {
    if (erro !== undefined) descartadas.add(1)
  })
  // Conexão ociosa que o Postgres derrubou: o pool a remove.
  pool.on('error', () => descartadas.add(1))
}

/**
 * `api.pulso.idade_s`: os segundos desde o último pulso bem-sucedido desta instância, lidos no momento da coleta. Sem pulso ainda (a instância não chegou ao primeiro),
 * a série não existe: o alerta não dispara por quem acabou de subir, e a instância só abre a porta depois do primeiro pulso.
 */
export function observePulsoDaApi(medidor: Meter, idadeEmSegundos: () => number | undefined): void {
  medidor.createObservableGauge(METRICS.idadeDoPulso, { description: 'Segundos desde o último pulso bem-sucedido desta instância da API' }).addCallback((observador) => {
    const idade = idadeEmSegundos()
    if (idade !== undefined) observador.observe(idade)
  })
}

/** Instância de Redis que o processo usa: o de fila (BullMQ, vagas, uso, realtime) ou o de cache (rate limit). */
export type RedisInstance = 'fila' | 'cache'

/**
 * `redis.disponivel{instancia}`: 1 só se todos os clientes do processo para aquela instância estão
 * prontos. Lê o estado do cliente, sem mandar comando: com o Redis fora, a coleta não espera nada.
 */
export function observeRedis(medidor: Meter, clientes: Partial<Record<RedisInstance, readonly Redis[]>>): void {
  medidor.createObservableGauge(METRICS.redisDisponivel, { description: '1 se o Redis responde a este processo' }).addCallback((observador) => {
    for (const [instancia, daInstancia] of Object.entries(clientes)) {
      if (daInstancia === undefined || daInstancia.length === 0) continue
      observador.observe(daInstancia.every((cliente) => cliente.status === 'ready') ? 1 : 0, { instancia })
    }
  })
}

/**
 * `limite.seguro_ativo`: a proporção das requisições limitadas pelo seguro em memória na janela recente. Com mais de
 * uma fonte (o rate limit no Redis de cache e, no Redis de fila, o contador de tentativas, os contadores por IP e o
 * desafio do login e os limites da sala), vale a maior: o alerta `seguro-limite-ativo` dispara quando qualquer uma conta sozinha em memória.
 */
export function observeInsuranceLimiter(medidor: Meter, ...fontes: ReadonlyArray<{ readonly proporcaoDoSeguro: number }>): void {
  medidor
    .createObservableGauge(METRICS.seguroAtivo, { description: 'Proporção das requisições limitadas pelo seguro em memória, de 0 a 1' })
    .addCallback((observador) => observador.observe(Math.max(0, ...fontes.map((fonte) => fonte.proporcaoDoSeguro))))
}

/** `realtime.conexoes`: conexões abertas nesta instância, sem rótulo de escola nem de sala. */
export function observeRealtimeConnections(medidor: Meter, conexoesAbertas: () => number): void {
  medidor
    .createObservableGauge(METRICS.conexoesRealtime, { description: 'Conexões abertas nesta instância do realtime' })
    .addCallback((observador) => observador.observe(conexoesAbertas()))
}

/** p99 do atraso do event loop entre duas coletas: job de CPU no event loop, GC longo, travamento. */
export function observeEventLoop(medidor: Meter): void {
  const monitor = monitorEventLoopDelay({ resolution: 20 })
  monitor.enable()
  medidor.createObservableGauge(METRICS.atrasoEventLoop, { unit: 's', description: 'p99 do atraso do event loop' }).addCallback((observador) => {
    // O histograma registra em nanossegundos. Zerado a cada coleta: o valor é o do intervalo, não desde o boot.
    observador.observe(monitor.percentile(99) / 1e9)
    monitor.reset()
  })
}
