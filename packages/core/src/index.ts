export {
  REQUEST_ID_HEADER,
  currentContext,
  setContextOperador,
  setContextSessao,
  runInContext,
  requireContextOperador,
  contextMiddleware,
  resolveRequestId,
} from './context/context.js'
export type { RequestContext, RequestSessao, RequestSessaoDeRequisicao } from './context/context.js'
export { requireAnoEmCurso } from './context/ano-em-curso.js'
export { requireEscolaId } from './context/context-escola.js'
export {
  AMBIENTES,
  InvalidConfigError,
  EMISSOR_TOKEN,
  loadAuthConfig,
  isLoginProtectionDisabled,
  isEscolaConcurrencyLimitDisabled,
  MOTIVO_PROTECAO_DO_LOGIN_DESLIGADA_EM_PRODUCAO,
  MOTIVO_VAGAS_DESLIGADAS_EM_PRODUCAO,
  TAMANHO_MINIMO_CHAVE_ASSINATURA,
  validateEnvironment,
} from './config/validate-config.js'
export type { Environment, AuthConfig } from './config/validate-config.js'
export { SecretCipher, SecretDecryptionError } from './cripto/secret-cipher.js'
export type { CipheredSecret } from './cripto/secret-cipher.js'
export {
  ADAPTADORES_DE_EMAIL,
  BYTES_DA_CHAVE_DO_TOKEN_DE_EMAIL,
  emailEnvSchema,
  loadChaveDoTokenDeEmail,
  loadEmailConfig,
  MOTIVO_EMAIL_FALSO_EM_PRODUCAO,
  MOTIVO_EMAIL_NO_MAILPIT,
  MOTIVO_EMAIL_SEM_PROVEDOR_ID,
  MOTIVO_EMAIL_SEM_SERVIDOR,
  MOTIVO_EMAIL_SEM_TLS,
  VERSAO_DA_CHAVE_DO_TOKEN_DE_EMAIL,
} from './email/email-config.js'
export type { EmailAdapterKind, EmailConfig } from './email/email-config.js'
export { EmailSendError } from './email/email-sender.js'
export type { EmailSender, MensagemDeEmail, NaturezaDaFalhaDeEmail } from './email/email-sender.js'
export { createEmailSender } from './email/criar-email-sender.js'
export { FakeEmailSender } from './email/fake-email-sender.js'
export { LimiteDeEmailPorMinuto, tetoDoConvite } from './email/limite-por-minuto.js'
export type { ClasseDoEmail, ConsumoDeEmail, LimiteDeEmail, PontoDeEmail } from './email/limite-por-minuto.js'
export { mensagemDoConvite } from './email/mensagem-do-convite.js'
export { mensagemDoLinkDaConta } from './email/mensagem-do-link-da-conta.js'
export { opcoesDoTransporte, PRAZO_DO_ENVIO_SMTP_MS, SmtpEmailSender } from './email/smtp-email-sender.js'
export type { SmtpConfig } from './email/smtp-email-sender.js'
export { CANCELAR_O_ENVIO_DO_CONVITE } from './convite/cancelar-envio.js'
export { pingDatabase, createPool, isConnectionError } from './db/pool.js'
export type { DatabaseConfig, DatabasePool } from './db/pool.js'
export { createDatabase, loadDatabaseConfig, schema } from './db/database.js'
export type { Database, Schema, DatabaseTransaction } from './db/database.js'
export { LOCK_TIMEOUT_MIGRACAO_MS, migrate, MigrationFailedError, PASTA_MIGRACOES, TENTATIVAS_MIGRACAO } from './db/migrate.js'
export type { MigrationConfig } from './db/migrate.js'
export { jobRegistro } from './db/schema/job-registro.js'
export { unscopedJustification, Unscoped, TAMANHO_MINIMO_JUSTIFICATIVA_SEM_ESCOPO } from './db/unscoped.decorator.js'
export {
  OperationalSettings,
  readJanelaPadrao,
  readVagasPadrao,
  NOVA_TENTATIVA_DA_CONFIGURACAO_MS,
  resolverJanela,
  resolverLimites,
  resolverVagas,
  resolverVagasDaEscola,
  VAGAS_SEM_LIMITE,
  VALIDADE_DA_CONFIGURACAO_MS,
} from './settings/operational-settings.js'
export type { CampoDaJanelaDescartado, RateLimits, OperationalSettingsOptions, ConcurrencyByQueue } from './settings/operational-settings.js'
export { estaNaJanela, fusoValido, msDoHorario, proximaAbertura, ultimaNoite } from './queue/janela-letiva.js'
export type { JanelaLetiva } from './queue/janela-letiva.js'
export { systemClock } from './clock.js'
export type { Clock } from './clock.js'
export { OperationalSettingsRepository } from './settings/operational-settings.repository.js'
export type { OperationalSettingsRow } from './settings/operational-settings.repository.js'
export { configuracaoOperacionalEscola } from './db/schema/configuracao-operacional-escola.js'
export type { ConfiguredConcurrency } from './db/schema/configuracao-operacional-escola.js'
export { DispatchRepository, IDADE_PARA_RECONCILIAR_SEGUNDOS, RESERVA_SEGUNDOS, TETO_DA_CONTAGEM_DE_FALHOS, TETO_DA_CONTAGEM_DE_PENDENTES } from './queue/dispatch.repository.js'
export type { SweepCursor, EscolaWithPendingJobs, JobToSweep, ReservedJob, FailedJobsMeasurement, PendingJobsMeasurement } from './queue/dispatch.repository.js'
export { QUEUES_BY_PRIORITY, bullmqQueueName, WORKER_POOL_OPTIONS_BY_QUEUE } from './queue/queues.js'
export type { WorkerPoolOptions } from './queue/queues.js'
export { DONO_DAS_VAGAS_DO_SISTEMA, INTERVALO_RENOVACAO_DA_VAGA_MS, EscolaConcurrencyLimiter, VALIDADE_DA_VAGA_MS } from './queue/escola-concurrency-limiter.js'
export { JobOutbox, QUEUE_PRIORITY } from './queue/job-outbox.js'
export { JobExecutor, SlotReleasedNotifier, JobAdiadoError, JobFailureError, ESPERA_POR_VAGA_MS, SORTEIO_DO_ADIAMENTO_MS } from './jobs/index.js'
export type { JobExecution, JobExecutorDependencies, JobProcessor, JobProcessors, QueuedJob, MotivoDoAdiamento } from './jobs/index.js'
export { JobRejectionReason, JobRequestRejectedError } from './queue/job-request-rejected.error.js'
export { CANAL_NOTIFICACAO_JOB, JobOutboxRepository, PREFIXO_TIPO_SISTEMA } from './queue/job-outbox.repository.js'
export type { RegisteredJobState, JobToRun, IdempotencyKeyResult, JobStartResult } from './queue/job-outbox.repository.js'
export { SyntheticEffectRepository, SYNTHETIC_EFFECT_TABLE } from './queue/synthetic-effect.repository.js'
export type { SyntheticEffect } from './queue/synthetic-effect.repository.js'
export { JobNotificationListener } from './queue/job-notification-listener.js'
export {
  queuedJobDataSchema,
  jobExecutor,
  jobOptions,
  RETENCAO_JOB_CONCLUIDO_SEGUNDOS,
  RETENCAO_JOB_FALHO_SEGUNDOS,
} from './queue/publishing.js'
export type { QueuedJobData, PublishedJobOptions } from './queue/publishing.js'
export { CalendarioRepository, ContaDaPlanilhaPerdidaError, isFalhaDeTrava, runPlanilha, GradeRepository, ImportacaoIlegivelError, ImportacaoRepository, MotorDePlanilha, TENTATIVAS_DO_JOB } from './importacao/index.js'
export type { DaLista, ImportacaoLida, ListaRow, ResultadoDaExecucao } from './importacao/index.js'
export { DomainException, HTTP_STATUS_BY_CODE, DEFAULT_RETRY_AFTER_SECONDS } from './error/domain.exception.js'
export { AllExceptionsFilter } from './error/all-exceptions.filter.js'
export { mapPostgresError } from './error/map-postgres-error.js'
export { isPostgresError, postgresErrorIn, summarizeError } from './error/summarize-error.js'
export type { PostgresError, ErrorSummary } from './error/summarize-error.js'
export { AuthGuard, requestIdentity, requestSessao, requestSessaoDeRequisicao } from './identidade/auth.guard.js'
export {
  ALGORITMO_TOKEN,
  operadorBearer,
  COOKIE_SESSAO_DE_OPERADOR,
  operadorCookie,
  extractBearerToken,
  FOLGA_DE_RELOGIO_DO_DESAFIO_SEGUNDOS,
  iatDoDesafioConfere,
  TIPO_DESAFIO,
  TIPO_DESAFIO_DE_OPERADOR,
  TIPO_TOKEN,
  TIPO_TOKEN_DE_OPERADOR,
  VALIDADE_MAXIMA_TOKEN_SEGUNDOS,
  verifyToken,
  verifyOperadorToken,
} from './identidade/verify-token.js'
export { operacaoMarker, OPERACAO_ENTRY_KEY, OPERACAO_ROUTE_KEY } from './identidade/operacao-markers.js'
export type { OperacaoMarker } from './identidade/operacao-markers.js'
export { isChallengeBearer, isRouteWithoutSessao } from './identidade/route-without-sessao.js'
export type { Identity, VerifiedOperadorToken, VerifiedToken } from './identidade/verify-token.js'
export { TokenIssuer, OperadorTokenIssuer, VALIDADE_TOKEN_ACESSO_SEGUNDOS } from './identidade/token-issuer.js'
export type { AccessTokenRequest, OperadorTokenRequest, AccessToken } from './identidade/token-issuer.js'
export { avaliarSessao, inatividadeDoPapel, sessaoAindaVale, tokenDaUltimaRenovacao, TOLERANCIA_DE_INATIVIDADE_MIN } from './identidade/avaliar-sessao.js'
export type { EstadoDaSessao } from './identidade/avaliar-sessao.js'
export { SessaoGuard } from './identidade/sessao.guard.js'
export type { SessaoReader } from './identidade/sessao.guard.js'
export { SessaoRepository } from './identidade/sessao.repository.js'
export type { SessaoRow } from './identidade/sessao.repository.js'
export { IdPipe, ZodValidationPipe } from './pipes/index.js'
export type { IdPipeOptions, ZodValidationPipeOptions } from './pipes/index.js'
export { PermissaoBootCheck, RoutesWithoutPermissaoError, routesWithoutPermissao } from './permissao/permissao-boot-check.js'
export type { UndeclaredRoute } from './permissao/permissao-boot-check.js'
export { PermissaoGuard } from './permissao/permissao.guard.js'
export { PERMISSAO_KEY, RequirePermissao } from './permissao/require-permissao.decorator.js'
export type { PermittedCell } from './permissao/require-permissao.decorator.js'
export { CAMINHOS_REDACT, CHAVES_DE_CREDENCIAL, CHAVES_DE_IDENTIDADE, CHAVES_PESSOAIS, createLogger, registerProcessErrorHandlers, TEXTO_REMOVIDO } from './log/logger.js'
export { throttledWarn } from './log/throttled-warn.js'
export { NestLogger, TEXTO_MENSAGEM_OMITIDA } from './log/nest-logger.js'
export type { LoggerBase, LoggerOptions } from './log/logger.js'
export { ARQUIVO_BATIMENTO, Heartbeat, COMANDO_HEALTHCHECK_BATIMENTO, IDADE_MAXIMA_BATIMENTO_MS } from './runtime/heartbeat.js'
export { GracefulShutdown, loadGracefulShutdownConfig, OCIOSIDADE_HTTP_MS } from './runtime/graceful-shutdown.js'
export type { GracefulShutdownConfig, ReadinessResult } from './runtime/graceful-shutdown.js'
export {
  IP_DESCONHECIDO,
  clientIp,
  JANELA_LIMITE_SEGUNDOS,
  insuranceLimit,
  PREFIXO_LIMITE_BUSCA_TITULAR,
  PREFIXO_LIMITE_COMECAR_PROVA,
  PREFIXO_LIMITE_IMPORTACAO,
  PREFIXO_LIMITE_SAIDA_DA_ABA,
  PREFIXO_LIMITE_CONTESTACAO,
  PREFIXO_VAGAS_DA_IMPORTACAO,
  PREFIXO_VAGAS_DO_PDF_POR_USUARIO,
  PREFIXO_VAGAS_DO_PDF_POR_ESCOLA,
  PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO,
  PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA,
  PREFIXO_LIMITE_ESCOLA,
  PREFIXO_LIMITE_IP,
  PREFIXO_LIMITE_IP_LOGIN,
  PREFIXO_LIMITE_IP_OPERACAO,
  PREFIXO_LIMITE_OPERADOR,
  PREFIXO_LIMITE_USUARIO,
  retryAfterSeconds,
} from './rate-limit/keys.js'
export { CotaPorHora, MS_DA_JANELA_DA_COTA } from './rate-limit/cota-por-hora.js'
export type { ConsumoDaCota, CotaPorHoraOpcoes, PontosGastos } from './rate-limit/cota-por-hora.js'
export { isOverIpLimit, RateLimitGuard, requestIp } from './rate-limit/rate-limit.guard.js'
export { RateLimiter, loadRateLimitConfig } from './rate-limit/rate-limiter.js'
export type { RateLimitConfig, RateLimitResult } from './rate-limit/rate-limiter.js'
export { TrustedProxies } from './rate-limit/trusted-proxies.js'
export { AcceptsChallenge, DowngradeRateLimit, IS_PUBLIC_KEY, Public, SkipRateLimit } from './rate-limit/route-markers.decorator.js'
export { ComecarProvaRateLimit, COMECAR_PROVA_RATE_LIMIT_KEY } from './rate-limit/comecar-prova-rate-limit.decorator.js'
export { SaidaDaAbaRateLimit, SAIDA_DA_ABA_RATE_LIMIT_KEY } from './rate-limit/saida-da-aba-rate-limit.decorator.js'
export { ContestacaoRateLimit, CONTESTACAO_RATE_LIMIT_KEY } from './rate-limit/contestacao-rate-limit.decorator.js'
export { ImportacaoRateLimit, IMPORTACAO_RATE_LIMIT_KEY } from './rate-limit/importacao-rate-limit.decorator.js'
export { SchoolSemaphore, VALIDADE_DA_VAGA_DA_PLANILHA_MS } from './rate-limit/school-semaphore.js'
export type { Vaga, SchoolSemaphoreOptions } from './rate-limit/school-semaphore.js'
export { TitularSearchRateLimit, TITULAR_SEARCH_RATE_LIMIT_KEY } from './rate-limit/titular-search-rate-limit.decorator.js'
export { createApiRedisClient, createQueueRedisClient, TIMEOUT_COMANDO_REDIS_API_MS, TIMEOUT_COMANDO_REDIS_FILA_MS } from './redis/clients.js'
export { usoInfraDiario } from './db/schema/uso-infra-diario.js'
export { orcamentoIaDoMes } from './db/schema/orcamento-ia-do-mes.js'
export {
  alunosAtivosDaEscola,
  COLUNAS_DO_USO_DE_IA,
  custoDaEscolaNoMes,
  faixaDoDia,
  faixaDoMes,
  OrcamentoDoMesRepository,
  usoDeIaLido,
} from './ia/orcamento-do-mes.repository.js'
export type { FaixaDeTempo, UsoDeIa, UsoDeIaDaLinha, UsoDeIaDoMes } from './ia/orcamento-do-mes.repository.js'
export { diaAnterior, diaDeUso, diaValido, FORMATO_DIA, FORMATO_MES, FUSO_DO_USO, limitesDoMes } from './usage/usage-day.js'
export { CHAVES_POR_LEITURA, UsageMeter, VALIDADE_DO_CONTADOR_SEGUNDOS } from './usage/usage-meter.js'
export type { DailyCount, UsageMetric, UsageMeterOptions } from './usage/usage-meter.js'
export { UsageInterceptor } from './usage/usage.interceptor.js'
export { UsageRepository } from './usage/usage.repository.js'
export type { UsagePeriod } from './usage/usage.repository.js'
export { startTelemetry, loadTelemetryConfig, globalMeter, NOME_DO_MEDIDOR, PRAZO_DA_EXPORTACAO_MS } from './telemetry/start.js'
export { metricsTemporality } from './telemetry/temporality.js'
export type { TelemetryConfig, InstrumentedService, Telemetry } from './telemetry/start.js'
export {
  LIMITES_DO_HISTOGRAMA_HTTP_S,
  METRICS,
  METRICS_WITH_ESCOLA,
  httpMetricsMiddleware,
  observeRealtimeConnections,
  observeEventLoop,
  observeDatabasePool,
  observePulsoDaApi,
  observeRedis,
  observeInsuranceLimiter,
  observeProvedorDeReserva,
  ROTA_NAO_ENCONTRADA,
  requestRoute,
  ROTULO_ESCOLA,
} from './telemetry/metrics.js'
export type { RedisInstance } from './telemetry/metrics.js'
export type { Meter } from '@opentelemetry/api'
export { FATIAS_DA_PROPORCAO_DO_SEGURO, JANELA_DA_PROPORCAO_DO_SEGURO_MS, SlidingWindowRatio } from './rate-limit/sliding-window-ratio.js'
export { ExpurgoDeJobsRepository, expurgoExpiredBatchStatement, LOTE_DO_EXPURGO, RETENCAO_JOB_REGISTRO_DIAS } from './retencao/expurgo-de-jobs.repository.js'
export {
  ALVOS_DO_EXPURGO_DE_ACESSO,
  ExpurgoDeAcessoRepository,
  expurgoAccessBatchStatement,
  RETENCAO_CONVITE_DIAS,
  RETENCAO_IMPORTACAO_DIAS,
  RETENCAO_INCIDENTE_ANOS,
  RETENCAO_INDISPONIBILIDADE_MESES,
  RETENCAO_REGISTRO_ACESSO_MESES,
  RETENCAO_SESSAO_DIAS,
} from './retencao/expurgo-de-acesso.repository.js'
export type { AlvoDoExpurgoDeAcesso } from './retencao/expurgo-de-acesso.repository.js'
export { rede, TIPOS_DE_REDE } from './db/schema/rede.js'
export type { TipoDeRede } from './db/schema/rede.js'
export { escola, FORMATO_SLUG, INATIVIDADE_ALUNO_PADRAO_MIN, INATIVIDADE_EQUIPE_PADRAO_MIN, TAMANHO_MAXIMO_SLUG } from './db/schema/escola.js'
export { FORMATO_OPERADOR } from './db/schema/auditoria.js'
export { anoLetivo, SITUACOES_DE_ANO_LETIVO } from './db/schema/ano-letivo.js'
export type { SituacaoDeAnoLetivo } from './db/schema/ano-letivo.js'
export { conta } from './db/schema/conta.js'
export { codigoRecuperacao } from './db/schema/codigo-recuperacao.js'
export { FINALIDADES_DO_LINK_DA_CONTA, linkDaConta, type FinalidadeDoLinkDaConta } from './db/schema/link-da-conta.js'
export { usuario } from './db/schema/usuario.js'
export { serie } from './db/schema/serie.js'
export { disciplina } from './db/schema/disciplina.js'
export { turma } from './db/schema/turma.js'
export { vinculo } from './db/schema/vinculo.js'
export { credencialMatricula } from './db/schema/credencial-matricula.js'
export { listaNome } from './db/schema/lista-nome.js'
export { acessoTurma } from './db/schema/acesso-turma.js'
export { reivindicacao } from './db/schema/reivindicacao.js'
export type { ContaProvadaDoPedido } from './db/schema/reivindicacao.js'
export { retencaoEscola } from './db/schema/retencao-escola.js'
export { importacaoPlanilha } from './db/schema/importacao-planilha.js'
export { alocacao } from './db/schema/alocacao.js'
export { aula } from './db/schema/aula.js'
export { eventoCalendario } from './db/schema/evento-calendario.js'
export { suboperador, suboperadorEscola } from './db/schema/suboperador.js'
export { SuboperadorDaEscolaRepository } from './titular/suboperador-da-escola.repository.js'
export type { SuboperadorLidoPelaEscola, SuboperadorParaAConferenciaDaD62 } from './titular/suboperador-da-escola.repository.js'
export { Compartilhamento } from './titular/compartilhamento.js'
export { haHomonimoDoTitular } from './titular/homonimo.js'
export { nomeComparavel } from './titular/nome-comparavel.js'
export { COLUNAS_DA_TROCA_DE_NOME, FAIXA_DA_TROCA_DE_NOME, NOME_REMOVIDO, trocaDoNome, TrocaDeNome } from './titular/troca-de-nome.js'
export type { ColunaDaTroca, PedidoDeTroca, ResultadoDaTroca } from './titular/troca-de-nome.js'
export { EliminacaoDoTitular } from './titular/eliminacao-do-titular.js'
export { EliminacaoDoTitularRepository } from './titular/eliminacao-do-titular.repository.js'
export type { EliminacaoOptions, ResultadoDaEliminacao } from './titular/eliminacao-do-titular.js'
export { alunoTrailStatement } from './titular/compartilhamento.repository.js'
export type { AlvoDoCompartilhamento } from './titular/compartilhamento.js'
export { incidente, incidenteEscola } from './db/schema/incidente.js'
export { IncidenteDaEscolaRepository } from './titular/incidente-da-escola.repository.js'
export type { IncidenteLidoPelaEscola } from './titular/incidente-da-escola.repository.js'
export { pedidoTitular } from './db/schema/pedido-titular.js'
export { arquivoTitular } from './db/schema/arquivo-titular.js'
export { InMemoryFileStorage, FileStorageUnavailableError } from './titular/file-storage.js'
export type { FileStorage, DownloadUrlOptions, FakeSignedUrl, PrazoDoObjeto } from './titular/file-storage.js'
export { ArquivoDoTitularRepository, objectKey } from './titular/arquivo-do-titular.repository.js'
// O que a extração do PDF usa sem o `pdfjs`: o extrator em si está em `@educa/core/material`, para o resto do sistema não carregar o leitor de PDF.
export { ExtracaoDoMaterialRepository } from './material/extracao.repository.js'
export { AgendamentoDaClassificacaoRepository, ANTES_DA_PRIMEIRA_SECAO, EXECUCOES_POR_NOITE_DA_ESCOLA, SECOES_POR_LOTE_DO_AGENDAMENTO, TETO_DE_FALHAS_SEGUIDAS } from './material/agendamento-da-classificacao.repository.js'
export { ClassificacaoAtrasadaRepository } from './material/classificacao-atrasada.repository.js'
export type { Agendado, AlvoDaMudancaDeRecorte, FiltroDoAgendamento, SecaoParaAgendar } from './material/agendamento-da-classificacao.repository.js'
export type { MaterialParaExtrair } from './material/extracao.repository.js'
export { chaveDoTemporario, PRAZO_DO_OBJETO_DO_MATERIAL_MS } from './material/temporario.js'
export { uuidV7 } from './material/uuid-v7.js'
export { EnvioDeMaterialRepository, ESPERA_MAXIMA_PELA_LINHA_DO_ENVIO_MS } from './material/envio-de-material.repository.js'
export { VarreduraDoMaterialRepository } from './material/varredura.repository.js'
export { capituloDoMaterial, habilidadeDaSecao, licencaDeMaterial, materialSerie, secaoDoMaterial } from './db/schema/material.js'
export { habilidadeBncc } from './db/schema/habilidade-bncc.js'
export { BnccRepository } from './bncc/bncc.repository.js'
export type { FiltroDeHabilidades, HabilidadeDaBncc } from './bncc/bncc.repository.js'
export { CARACTERES_DO_COMECO_DA_SECAO, CARACTERES_DOS_SUBTITULOS_DA_SECAO, CARACTERES_LIDOS_POR_PAGINA, PAGINAS_LIDAS_POR_SECAO, textoDaSecao } from './material/texto-das-secoes.js'
export type { AlvoDaVarredura } from './material/varredura.repository.js'
export type { ArquivoAApagar, ArquivoLido, PedidoDoUsuario, PedidoParaMontar } from './titular/arquivo-do-titular.repository.js'
export { selectColumns, LEITURAS_DO_ARQUIVO, LeituraDoTitular } from './titular/leitura-do-titular.js'
export type { CompartilhamentoDoArquivo, DocumentoDoTitular, TableRows, PedidoDeLeitura } from './titular/leitura-do-titular.js'
export { RetencaoDaEscolaRepository } from './retencao/retencao-da-escola.repository.js'
export type { AjusteAGravar } from './retencao/retencao-da-escola.repository.js'
export { expurgoExecucao } from './db/schema/expurgo-execucao.js'
export {
  ALVOS_DO_EXPURGO_DA_ESCOLA,
  CATEGORIAS_DO_EXPURGO,
  ExpurgoDaEscolaRepository,
  expurgoDeactivatedPeopleStatement,
  expurgoSchoolBatchStatement,
  expurgoRecordStatement,
  LIMITE_DE_ELIMINACOES_ENFILEIRADAS_POR_NOITE,
  LOTE_MAXIMO_DO_ALVO,
  NOITES_DO_ALERTA,
  noitesSeguidasSemConcluir,
  ordemDaNoite,
  RETENCAO_EXPURGO_EXECUCAO_MESES,
} from './retencao/expurgo-da-escola.repository.js'
export type { AlvoDoExpurgoDaEscola, CategoriaDoExpurgo, EliminacoesEnfileiradas, LoteDoExpurgo, NoiteDoExpurgo, PrazoDoLote } from './retencao/expurgo-da-escola.repository.js'
export { CronEscolasRepository } from './cron/cron-escolas.repository.js'
export * from './db/schema/mvp/tables.js'
export { convocadoDaSegundaChamada, extensaoDeTempo, indisponibilidade, pulsoDaApi, saidaDaAba, tempoAdicional } from './db/schema/prova-online.js'
export { folhaResposta, versaoDaProva } from './db/schema/prova-no-papel.js'
export { gabaritoCorrigido } from './db/schema/gabarito-corrigido.js'
export { contestacaoDeQuestao } from './db/schema/contestacao-de-questao.js'
export { correcaoDiscursiva, respostaDiscursiva } from './db/schema/discursiva.js'
export { suspensaoPelaTurmma } from './db/schema/suspensao-pela-turmma.js'
export type { ModoDaAplicacao } from './db/schema/atividade-aplicada.js'
export { contaExterna, PROVEDORES_EXTERNOS } from './db/schema/conta-externa.js'
export type { ProvedorExterno } from './db/schema/conta-externa.js'
export { provedorEscola } from './db/schema/provedor-escola.js'
export { convite, TIPOS_DE_CONVITE, VALIDADE_DO_CONVITE_HORAS, VALIDADE_DO_CONVITE_HORAS_POR_TIPO } from './db/schema/convite.js'
export { estadoDaCoordenacao } from './convite/estado-da-coordenacao.js'
export type { DadosDaCoordenacao, UltimoConviteDaCoordenacao } from './convite/estado-da-coordenacao.js'
export { CHAVE_DA_TRAVA_DO_CONVITE_DA_ESCOLA, ConviteDaEscolaRepository } from './convite/convite-da-escola.repository.js'
export { convidarProfessorDaPlanilha } from './convite/convidar-professor-da-planilha.js'
export { estadoDoProfessor } from './convite/estado-do-professor.js'
export type { DadosDoProfessor, UltimoConviteDoProfessor } from './convite/estado-do-professor.js'
export type { TipoDeConvite, CanalDeConvite } from './db/schema/convite.js'
export { DURACAO_DA_SESSAO_HORAS, METODOS_DE_SESSAO, MOTIVOS_DE_ENCERRAMENTO, sessao } from './db/schema/sessao.js'
export type { MetodoDeSessao, MotivoDeEncerramento } from './db/schema/sessao.js'
export { EVENTOS_DE_ACESSO, registroAcesso } from './db/schema/registro-acesso.js'
export type { EventoDeAcesso } from './db/schema/registro-acesso.js'
export {
  ACOES_DA_AUDITORIA_DA_OPERACAO,
  acessoOperacao,
  auditoriaOperacao,
  AUTOR_BOOTSTRAP,
  codigoRecuperacaoOperador,
  conviteOperador,
  EVENTOS_DE_ACESSO_DA_OPERACAO,
  MOTIVOS_DE_ENCERRAMENTO_DE_OPERADOR,
  operador,
  sessaoOperador,
  VALIDADE_DO_CONVITE_DE_OPERADOR_HORAS,
} from './db/schema/operador.js'
export type { AcaoDaAuditoriaDaOperacao, EventoDeAcessoDaOperacao, MotivoDeEncerramentoDeOperador } from './db/schema/operador.js'
export { ACOES_DE_AUDITORIA, CAMPOS_PROIBIDOS_NA_AUDITORIA, problemasDoMapaDeAcoes } from './auditoria/acoes.js'
export type { AcaoDeAuditoria, DefinicaoDeAcao, EstadosDaAcao } from './auditoria/acoes.js'
export { AuditoriaRejectedError, MOTIVOS_DE_RECUSA_DA_AUDITORIA } from './auditoria/auditoria-rejected.error.js'
export type { AuditoriaRejectionReason } from './auditoria/auditoria-rejected.error.js'
export { AuditoriaRecorder } from './auditoria/auditoria-recorder.js'
export type { DadosDaAuditoria } from './auditoria/auditoria-recorder.js'
// Só leitura: a escrita em `auditoria` tem uma porta só, o AuditoriaRecorder (a tabela e o insert ficam fora do pacote).
export { AuditoriaRepository, LIMITE_MAXIMO_DA_LISTAGEM, LIMITE_PADRAO_DA_LISTAGEM } from './auditoria/auditoria.repository.js'
export type { DatabaseExecutor, RecusaDeMaterialContada, RegistroAuditado } from './auditoria/auditoria.repository.js'
export { AUTOR_DA_TURMMA, autorParaAEscola } from './auditoria/autor-para-a-escola.js'
export type { AutorDoRegistro, AutorParaAEscola } from './auditoria/autor-para-a-escola.js'
// Camada de IA (regra 30): o domínio importa a porta, as tarefas e os erros; adaptador é detalhe daqui.
export {
  ADAPTADORES_DE_IA,
  IDENTIDADE_DA_RESERVA_FALSA,
  llmEnvSchema,
  loadLLMConfig,
  MOTIVO_ADAPTADOR_FALSO_EM_PRODUCAO,
  MOTIVO_LLM_SEM_ENDERECO,
  MOTIVO_LLM_SEM_MODELO,
  MOTIVO_PROCESSAMENTO_LOCAL_EM_ENDERECO_DE_FORA,
  MOTIVO_RECUO_MAIOR_QUE_O_PRAZO,
} from './config/llm-config.js'
export type { LLMAdapterKind, LLMConfig, ModelConfig, ReservaConfig } from './config/llm-config.js'
export type { Perfil } from './ia/perfis.js'
export { LLM_ERROR_CODES, LLMError } from './ia/errors.js'
export type { LLMErrorCode } from './ia/errors.js'
export type { DeclaracaoDeSoberania, LLMProvider, GenerationMeasurement, OutputSource, GenerationRequest, GenerationResult } from './ia/port.js'
export { MaterialSemConteudoAproveitavelError } from './ia/task.js'
export type { PromptData, TaskDefinition, ModelRequest, VersionedPrompt } from './ia/task.js'
export { chaveDoPreco, consumoEstimadoDaInterrompida, custoDaChamada, destinosDaInterrompida, InMemoryConsumo, InMemoryOrcamento, PRECO_DOS_MODELOS, precoDoModelo } from './ia/consumo.js'
export type { PrecoDoModelo, TabelaDePrecos, VigenciaDePreco, OrcamentoCode, OrcamentoQuery, ConsumoDeIa, DestinoDoAdaptador, DestinosConfigurados, OrcamentoDecision, InMemoryOrcamentoLimits, OrcamentoDeIa, RegistroDeConsumo } from './ia/consumo.js'
export { exigirFuncaoAtiva, InMemorySuspensoes } from './ia/suspensao.js'
export { SuspensaoRepository } from './ia/suspensao.repository.js'
export type { SuspensaoDeFuncao, SuspensaoVigente } from './ia/suspensao.js'
export { MEIO_ABRE_O_DISJUNTOR_EM_MS } from './ia/resilient-adapter.js'
export { custoDoPasso, custoDoPiorCaminho, passoCabe, passosDoPiorCaminho, PRECO_TETO_POR_PERFIL, TAREFAS_SEM_MODELO_MENOR } from './ia/limite-da-execucao.js'
export { SEM_GASTO_ANTERIOR, type GastoAnterior, type GastoDaExecucao, type LimiteDaExecucao } from './ia/gasto-da-execucao.js'
export { adaptadorDaReserva, createLLMGateway, destinoDoAdaptador, ESPERA_MAXIMA_DA_VAGA_MS, MODELO_DA_REGRA_FIXA, MOTIVO_MODELO_MENOR_SEM_PRECO, MOTIVO_MODELO_SEM_PRECO, LLMGateway } from './ia/llm-gateway.js'
export type { LLMGatewayDependencies, LLMGatewayPorts, LLMLogger } from './ia/llm-gateway.js'
export { categoriasDasTarefas, categoriasEnviadasPelasTarefas, INTERVALO_DA_NOVA_CONFERENCIA_MS, motivosDaD62, SoberaniaNaSubida } from './ia/soberania.js'
export type { ConferenciaDaReserva, MotivoDaD62, SoberaniaNaSubidaOpcoes } from './ia/soberania.js'
export { FakeAdapter, MODELO_FALSO, MODELO_FALSO_MENOR } from './ia/fake-adapter.js'
export { aprovadaParaAReserva, MODELOS_APROVADOS, problemasDosModelosAprovados, reservaElegivel, tarefasAprovadasParaAReserva } from './ia/modelos-aprovados.js'
export type { ContextoDaReserva, ModeloAprovado, ReservaDoGateway, TarefaDaReserva } from './ia/modelos-aprovados.js'
export { TokenLimiter } from './ia/token-limiter.js'
export type { FilaDeTokens, LimiteDeTokens, ReservaDeTokens, ResultadoDaReserva, TokenLimiterOptions } from './ia/token-limiter.js'
export { OpenAICompatAdapter } from './ia/openai-compat-adapter.js'
export type { ModelAdapter } from './ia/adapter.js'
export { ESTADOS_DA_EXECUCAO, EXECUCAO_INTERROMPIDA } from './ia/executor.js'
export type { CodigoDeFalhaDaExecucao, EstadoDaExecucao } from './ia/executor.js'
export { PRAZO_DA_EXECUCAO_MS, FOLGA_DO_PRAZO_MS } from './ia/prazo-da-execucao.js'
export { citacaoDaFrase, contextoDaTurmaSchema, fraseMaisProxima, frasesDoMaterial, trechoSchema } from './ia/material.js'
export type { ContextoDaTurma, Trecho } from './ia/material.js'
export { TASK_CATALOG } from './ia/tasks/index.js'
export { adaptarAtividade, adaptacaoInputSchema, tituloDaVersaoAdaptada } from './ia/tasks/adaptar-atividade.js'
export type { AdaptacaoInput } from './ia/tasks/adaptar-atividade.js'
export { atividadeObjetivaInputSchema, gerarAtividadeObjetiva } from './ia/tasks/gerar-atividade-objetiva.js'
export type { AtividadeObjetivaInput } from './ia/tasks/gerar-atividade-objetiva.js'
export { gerarRubrica, MAXIMO_DE_TRECHOS_DA_RUBRICA, rubricaInputSchema } from './ia/tasks/gerar-rubrica.js'
export type { RubricaInput } from './ia/tasks/gerar-rubrica.js'
export { planoDeAulaInputSchema, gerarPlanoDeAula } from './ia/tasks/gerar-plano-de-aula.js'
export type { PlanoDeAulaInput } from './ia/tasks/gerar-plano-de-aula.js'
export {
  atribuiNotaOuConceito,
  conversaPedeJulgamentoDeTextoDeAluno,
  enunciadoPedeJuizo,
  FALA_DE_RUBRICA_NA_CONVERSA,
  pedeJulgamentoDeTextoDeAluno,
  RECUSA_COM_O_CARTAO,
  RECUSA_DE_CORRECAO_DE_TEXTO_DE_ALUNO,
  RECUSA_QUE_APONTA_O_CARTAO,
  trazTextoColadoNaConversa,
  turnosQuePodemIrAoModelo,
} from './conformidade/d55.js'
export { assistenteInputSchema, propostaDoAssistenteSchema, assistenteOutputSchema, proporFerramenta } from './ia/tasks/propor-ferramenta.js'
export type { AssistenteInput, PropostaDoAssistente, AssistenteOutput } from './ia/tasks/propor-ferramenta.js'
export { relatorioInputSchema, relatorioOutputSchema, relatorioDaCorrecao } from './ia/tasks/relatorio-da-correcao.js'
export { CANDIDATAS_MAXIMAS, classificarSecoes, SECOES_POR_EXECUCAO } from './ia/tasks/classificar-secoes.js'
export type { ClassificarSecoesInput, ClassificarSecoesOutput } from './ia/tasks/classificar-secoes.js'
export type { RelatorioInput, RelatorioOutput } from './ia/tasks/relatorio-da-correcao.js'
export { analistaInputSchema, analistaOutputSchema, resumoDoAnalista } from './ia/tasks/resumo-do-analista.js'
export type { AnalistaInput, AnalistaOutput } from './ia/tasks/resumo-do-analista.js'
export {
  CLASSIFICACOES_DO_TURNO,
  tutorInputSchema,
  tutorOutputSchema,
  MENSAGEM_DE_ASSUNTO_DELICADO,
  MENSAGEM_DE_RISCO_A_VIDA,
  isAssuntoDelicado,
  turnoDoTutor,
} from './ia/tasks/turno-do-tutor.js'
export type { ClassificacaoDoTurno, TutorInput, TutorOutput } from './ia/tasks/turno-do-tutor.js'
export { AulaRepository, CHAVE_DA_TRAVA_DO_VINCULO_DA_AULA, SemanaRepository } from './semana/index.js'
export type { AlocacaoDaSemana, AnoDaSemana, EventoDaSemana, ItemDaSemana, RegistroDaSemana, VinculoDaSemana } from './semana/index.js'
export {
  ANULADA,
  corrigirTentativa,
  destaquesDaTentativa,
  DISTANCIA_DO_HISTORICO,
  FRACAO_QUE_E_QUASE_TODOS,
  MAXIMO_DE_LOTES_NO_HISTORICO,
  MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS,
  MINIMO_DE_QUESTOES_NO_HISTORICO,
  MINIMO_DE_QUESTOES_PARA_COMPARAR_COM_O_HISTORICO,
  MINIMO_DE_RESPOSTAS_PARA_MESMA_ALTERNATIVA,
  quaseTodosAcertaram,
} from './atividade/correcao-de-objetiva.js'
export type { CorrecaoCalculada, HistoricoAprovado, RespostaDaQuestao, RespostasDaTentativa, TentativaParaDestacar } from './atividade/correcao-de-objetiva.js'
export { CorrecaoDeObjetivaRepository } from './atividade/correcao-de-objetiva.repository.js'
export { descartarDiscursivasPendentes } from './atividade/descarte-de-discursiva.js'
export type { CorrecaoDoHistorico, CorteDoHistorico, ExtrasDoLote, LoteVigente, NovaCorrecao } from './atividade/correcao-de-objetiva.repository.js'
export { comOGabarito, gabaritoCorrigidoEm, gabaritoDesatualizado, gabaritoDoArtefato, gabaritoDoLote, gabaritoEfetivo, mesmoGabarito } from './atividade/gabarito.js'
export type { CorrecaoDatada, RegistroDoGabarito } from './atividade/gabarito.js'
export { GabaritoRepository } from './atividade/gabarito.repository.js'
export { situacaoDaContestacao } from './atividade/situacao-da-contestacao.js'
export { abaixoDaMetade, atividadesAplicadasDesde, atividadesDevidas } from './atividade/atencao.js'
export type { AcertoNaAtividade, AplicacaoDaAtividade, HabilidadeAbaixoDaMetade } from './atividade/atencao.js'
export { envioDaTentativa, venceu } from './atividade/envio-da-tentativa.js'
export type { TentativaDoEnvio } from './atividade/envio-da-tentativa.js'
export type { CorrecaoDoGabaritoComAutor } from './atividade/gabarito.repository.js'
export { idDoLoteDaTela, loteCandidato, loteDaTela } from './atividade/lote-da-tela.js'
export type { AplicacaoDoLote } from './atividade/lote-da-tela.js'
export { corrigirLote, encerrarPeloLimite, encerrarProva, estaAbertaAlemDoFimEfetivo, fimEfetivo, PRAZO_DO_ALERTA_DA_PROVA_ABERTA_MS, provaAbertaAlemDoFim, substituirOAprovado } from './atividade/encerramento.js'
export type { DesfechoDaRotina, FuncaoSuspensa } from './atividade/encerramento.js'
export { discursivaEscrita, EncerramentoDaProvaRepository } from './atividade/encerramento.repository.js'
export type { AplicacaoDaRotina, AplicacaoTravada, AttemptInProgress, TentativaVencida } from './atividade/encerramento.repository.js'
export { ProvasVencidasRepository } from './atividade/provas-vencidas.repository.js'
export type { ProvaVencida } from './atividade/provas-vencidas.repository.js'
export { pulsoEstaVelho, QuedasDaApiRepository } from './atividade/quedas-da-api.repository.js'
export type { LeituraDasQuedas } from './atividade/quedas-da-api.repository.js'
