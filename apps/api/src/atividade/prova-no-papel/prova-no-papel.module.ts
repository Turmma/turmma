import { PREFIXO_VAGAS_DO_PDF_POR_ESCOLA, PREFIXO_VAGAS_DO_PDF_POR_USUARIO, SchoolSemaphore, createLogger, globalMeter, type Database, type LoggerBase, type Meter } from '@educa/core'
import { PDFS_POR_ESCOLA, PDFS_POR_INSTANCIA, PDFS_POR_USUARIO, VALIDADE_DA_VAGA_DO_PDF_MS } from '@educa/shared'
import { Module, type DynamicModule } from '@nestjs/common'
import type { Redis } from 'ioredis'
import { DB } from '../../database.module.js'
import { REDIS_CACHE_CLIENT } from '../../rate-limit.module.js'
import { LimiteDoPdf } from './limite-do-pdf.js'
import { DiscursivasDoPapelController } from './discursivas-do-papel.controller.js'
import { DiscursivasDoPapelService } from './discursivas-do-papel.service.js'
import { ProvaNoPapelController } from './prova-no-papel.controller.js'
import { ProvaNoPapelService, type GeradorDeCadernos } from './prova-no-papel.service.js'

/**
 * O que a montagem decide do PDF dos cadernos (prova-no-papel, 4.0). **Nada vem do ambiente**: o `main.ts` não passa nada, e valem os padrões da Tech Spec §7c; o teste injeta o teto da instância e o gerador (o que espera uma promessa,
 * o que lança, o que espia o que recebe).
 */
export interface PdfDoPapelOptions {
  /** Quantos PDFs esta instância gera ao mesmo tempo (padrão: `PDFS_POR_INSTANCIA`). */
  readonly porInstancia?: number
  readonly gerador?: GeradorDeCadernos
}

export interface ProvaNoPapelModuleOpcoes {
  readonly pdf?: PdfDoPapelOptions | undefined
  /** Quantas instâncias da API dividem o limite: o seguro em memória das vagas de usuário e de escola usa o teto ÷ instâncias. */
  readonly instancias: number
  readonly logger?: LoggerBase | undefined
  readonly medidor?: Meter | undefined
}

/**
 * A prova no papel, do lado do professor (prova-no-papel, 3.0 e 4.0; D83): a lista, a reimpressão, o PDF dos cadernos com os três limites, a leitura, o lançamento à mão e o das discursivas (assistente-e-papel-na-discursiva, 7.0). O `AtividadeModule` o importa.
 * As vagas de usuário e de escola são `SchoolSemaphore` no Redis de cache da API (o `RateLimitModule` exporta o cliente).
 */
@Module({})
export class ProvaNoPapelModule {
  static forRoot(opcoes: ProvaNoPapelModuleOpcoes): DynamicModule {
    const pdf = opcoes.pdf ?? {}
    return {
      module: ProvaNoPapelModule,
      controllers: [ProvaNoPapelController, DiscursivasDoPapelController],
      providers: [
        {
          provide: LimiteDoPdf,
          useFactory: (cliente: Redis) => {
            return new LimiteDoPdf({
              porInstancia: pdf.porInstancia ?? PDFS_POR_INSTANCIA,
              porUsuario: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_POR_USUARIO, maximo: PDFS_POR_USUARIO, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
              porEscola: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_POR_ESCOLA, maximo: PDFS_POR_ESCOLA, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
            })
          },
          inject: [REDIS_CACHE_CLIENT],
        },
        {
          provide: ProvaNoPapelService,
          useFactory: (banco: Database, limite: LimiteDoPdf) =>
            new ProvaNoPapelService(banco, {
              limite,
              medidor: opcoes.medidor ?? globalMeter(),
              logger: opcoes.logger ?? createLogger({ servico: 'api' }),
              gerador: pdf.gerador,
            }),
          inject: [DB, LimiteDoPdf],
        },
        { provide: DiscursivasDoPapelService, useFactory: (banco: Database) => new DiscursivasDoPapelService(banco), inject: [DB] },
      ],
    }
  }
}
