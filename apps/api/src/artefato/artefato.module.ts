import { globalMeter, PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA, PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO, SchoolSemaphore, type Database, type LoggerBase, type Meter } from '@educa/core'
import { PDFS_POR_ESCOLA, PDFS_POR_INSTANCIA, PDFS_POR_USUARIO, VALIDADE_DA_VAGA_DO_PDF_MS } from '@educa/shared'
import { Module, type DynamicModule } from '@nestjs/common'
import type { Redis } from 'ioredis'
import { IaRequestRateLimit } from '../assistente/ai-request-rate-limit.js'
import { DB } from '../database.module.js'
import { ExecucaoScheduler } from '../ia/execucao.scheduler.js'
import { TrechoSearch } from '../material/trecho-search.js'
import { LimiteDoPdf } from '../atividade/prova-no-papel/limite-do-pdf.js'
import { REDIS_CACHE_CLIENT } from '../rate-limit.module.js'
import { ArtefatoController, ArtefatoTrocarHabilidadeGuard } from './artefato.controller.js'
import { ArtefatoService } from './artefato.service.js'
import { ExportacaoDoPdf, type GeradorDoPdfDoArtefato } from './exportacao-do-pdf.js'
import { FerramentasController } from './ferramentas.controller.js'
import { FerramentasService } from './ferramentas.service.js'

/** O que o teste injeta no PDF do artefato (discursiva-e-redacao, 3.0). **Nada vem do ambiente**: o `main.ts` não passa nada, e valem os padrões. */
export interface PdfDoArtefatoOptions {
  /** Quantos PDFs de artefato esta instância gera ao mesmo tempo (padrão: `PDFS_POR_INSTANCIA`). */
  readonly porInstancia?: number
  readonly gerador?: GeradorDoPdfDoArtefato
}

export interface ArtefatoModuleOptions {
  readonly pdf?: PdfDoArtefatoOptions | undefined
  /** Quantas instâncias da API dividem o limite: o seguro em memória das vagas de usuário e de escola usa o teto ÷ instâncias. */
  readonly instancias: number
  readonly logger: LoggerBase
  readonly medidor?: Meter | undefined
}

/**
 * As ferramentas e o artefato (MVP, A2; D18, D67): gerar atividade objetiva e plano de aula, abrir, renomear, exportar
 * em PDF e pedir a versão adaptada. O limite dos pedidos de IA vem do `AssistenteModule`, a busca de trechos, do
 * `MaterialModule`, e o agendador, do `IaModule`, os três globais. O PDF tem os próprios limites, em vagas no Redis de
 * cache da API (o `RateLimitModule` exporta o cliente).
 */
@Module({})
export class ArtefatoModule {
  static forRoot(opcoes: ArtefatoModuleOptions): DynamicModule {
    const pdf = opcoes.pdf ?? {}
    return {
      module: ArtefatoModule,
      controllers: [FerramentasController, ArtefatoController],
      providers: [
        ArtefatoTrocarHabilidadeGuard,
        {
          provide: FerramentasService,
          useFactory: (banco: Database, agendador: ExecucaoScheduler, limite: IaRequestRateLimit, trechos: TrechoSearch) => new FerramentasService(banco, agendador, limite, trechos),
          inject: [DB, ExecucaoScheduler, IaRequestRateLimit, TrechoSearch],
        },
        {
          provide: ExportacaoDoPdf,
          useFactory: (cliente: Redis) =>
            new ExportacaoDoPdf({
              limite: new LimiteDoPdf({
                porInstancia: pdf.porInstancia ?? PDFS_POR_INSTANCIA,
                porUsuario: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_USUARIO, maximo: PDFS_POR_USUARIO, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
                porEscola: new SchoolSemaphore(cliente, { prefixo: PREFIXO_VAGAS_DO_PDF_DO_ARTEFATO_POR_ESCOLA, maximo: PDFS_POR_ESCOLA, validadeMs: VALIDADE_DA_VAGA_DO_PDF_MS, instancias: opcoes.instancias }),
              }),
              medidor: opcoes.medidor ?? globalMeter(),
              logger: opcoes.logger,
              gerador: pdf.gerador,
            }),
          inject: [REDIS_CACHE_CLIENT],
        },
        {
          provide: ArtefatoService,
          useFactory: (banco: Database, agendador: ExecucaoScheduler, limite: IaRequestRateLimit, exportacao: ExportacaoDoPdf) => new ArtefatoService(banco, agendador, limite, exportacao),
          inject: [DB, ExecucaoScheduler, IaRequestRateLimit, ExportacaoDoPdf],
        },
      ],
    }
  }
}
