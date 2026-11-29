import {
  throttledWarn,
  OperationalSettings,
  OperationalSettingsRepository,
  createApiRedisClient,
  PREFIXO_VAGAS_DA_IMPORTACAO,
  RateLimiter,
  TrustedProxies,
  SchoolSemaphore,
  VALIDADE_DA_VAGA_DA_PLANILHA_MS,
  resolverLimites,
  type Database,
  type RateLimitConfig,
  type RateLimits,
} from '@educa/core'
import { VAGAS_DA_PLANILHA_POR_ESCOLA } from '@educa/shared'
import { Global, Inject, Logger, Module, type DynamicModule, type OnApplicationShutdown } from '@nestjs/common'
import type { Redis } from 'ioredis'
import { DB } from './database.module.js'

export const REDIS_CACHE_CLIENT = Symbol('REDIS_CACHE_CLIENT')
/** Os limites de requisição da escola do token: os da `configuracao_operacional_escola`, ou o padrão do ambiente. */
export const ESCOLA_RATE_LIMITS = Symbol('ESCOLA_RATE_LIMITS')
/** As vagas de planilha da escola: quantas prévias e gravares ela classifica ao mesmo tempo (F2, 5.0). */
export const VAGAS_DA_PLANILHA = Symbol('VAGAS_DA_PLANILHA')

/**
 * Rate limit da API: o cliente do Redis de cache, o limitador, os limites de cada escola e os
 * proxies confiáveis. A guarda
 * fica no módulo raiz, logo depois da autenticação, porque a ordem das guardas globais é a ordem
 * de registro.
 */
@Global()
@Module({})
export class RateLimitModule implements OnApplicationShutdown {
  private static readonly logger = new Logger('limite')

  static forRoot(config: RateLimitConfig): DynamicModule {
    let ultimoErroRegistradoEm = Number.NEGATIVE_INFINITY
    return {
      module: RateLimitModule,
      providers: [
        {
          provide: REDIS_CACHE_CLIENT,
          useFactory: () =>
            createApiRedisClient(config.redisCacheUrl, 'api-limite', () => {
              // Com o Redis fora, o ioredis erra a cada tentativa de reconexão: uma linha a cada 30 s basta.
              if (performance.now() - ultimoErroRegistradoEm < 30_000) return
              ultimoErroRegistradoEm = performance.now()
              RateLimitModule.logger.warn('limite.redis_indisponivel')
            }),
        },
        {
          provide: RateLimiter,
          useFactory: (cliente: Redis) => new RateLimiter(cliente, config),
          inject: [REDIS_CACHE_CLIENT],
        },
        {
          provide: ESCOLA_RATE_LIMITS,
          useFactory: (banco: Database): OperationalSettings<RateLimits> => {
            const padrao = { porUsuarioMin: config.porUsuarioMin, porEscolaMin: config.porEscolaMin }
            const avisarFalha = throttledWarn(() => RateLimitModule.logger.warn('limite.configuracao_indisponivel'))
            return new OperationalSettings(new OperationalSettingsRepository(banco), (linha) => resolverLimites(padrao, linha), {
              aoFalhar: avisarFalha,
            })
          },
          inject: [DB],
        },
        {
          provide: VAGAS_DA_PLANILHA,
          useFactory: (cliente: Redis) =>
            new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DA_IMPORTACAO, maximo: VAGAS_DA_PLANILHA_POR_ESCOLA, validadeMs: VALIDADE_DA_VAGA_DA_PLANILHA_MS, instancias: config.instancias }),
          inject: [REDIS_CACHE_CLIENT],
        },
        { provide: TrustedProxies, useValue: new TrustedProxies(config.proxiesConfiaveis) },
      ],
      exports: [RateLimiter, TrustedProxies, ESCOLA_RATE_LIMITS, VAGAS_DA_PLANILHA, REDIS_CACHE_CLIENT],
    }
  }

  constructor(@Inject(REDIS_CACHE_CLIENT) private readonly cliente: Redis) {}

  /** Depois de o servidor fechar: requisição em andamento durante a drenagem ainda passa pelo limite. */
  onApplicationShutdown(): void {
    this.cliente.disconnect()
  }
}
