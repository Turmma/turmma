import { createLogger, globalMeter, type Clock, type Database, type DatabasePool, type LoggerBase, type Meter } from '@educa/core'
import { Module, type DynamicModule } from '@nestjs/common'
import type { Redis } from 'ioredis'
import { DB, DB_POOL } from '../database.module.js'
import { FuncaoSuspensionCheck } from '../ia/funcao-suspension-check.js'
import { REDIS_LOGIN_CLIENT } from '../credencial/index.js'
import { AtividadeAplicadaController } from './atividade-aplicada/atividade-aplicada.controller.js'
import { AtividadeAplicadaService } from './atividade-aplicada/atividade-aplicada.service.js'
import { ExtensaoService } from './atividade-aplicada/extensao.service.js'
import { SegundaChamadaService } from './atividade-aplicada/segunda-chamada.service.js'
import { AtencaoController } from './atencao/atencao.controller.js'
import { AtencaoService } from './atencao/atencao.service.js'
import { EvolucaoService } from './atencao/evolucao.service.js'
import { FichaService } from './atencao/ficha.service.js'
import { ContestacaoController, RecusaDaContestacaoController } from './contestacao/contestacao.controller.js'
import { ContestacaoService } from './contestacao/contestacao.service.js'
import { CorrecaoService } from './correcao/correcao.service.js'
import { DesempenhoController } from './desempenho/desempenho.controller.js'
import { DesempenhoService } from './desempenho/desempenho.service.js'
import { CorrecaoDiscursivaController } from './discursiva/correcao-discursiva.controller.js'
import { CorrecaoDiscursivaService } from './discursiva/correcao-discursiva.service.js'
import { RespostaDiscursivaController } from './discursiva/resposta-discursiva.controller.js'
import { RespostaDiscursivaService } from './discursiva/resposta-discursiva.service.js'
import { CorrecaoDoGabaritoController } from './gabarito/gabarito.controller.js'
import { CorrecaoDoGabaritoService } from './gabarito/gabarito.service.js'
import { LoteReadMarker } from './correcao/lote-read-marker.js'
import { LoteController } from './correcao/lote.controller.js'
import { MinhaAtividadeController } from './minha-atividade/minha-atividade.controller.js'
import { MinhaAtividadeService } from './minha-atividade/minha-atividade.service.js'
import { sorteadorDeProducao, type Sorteador } from './minha-atividade/ordem-da-prova.js'
import { ProvaNoPapelModule, type PdfDoPapelOptions } from './prova-no-papel/prova-no-papel.module.js'
import { PulsoRepository } from './pulso/pulso.repository.js'
import { PulsoService, type Tique } from './pulso/pulso.service.js'
import { RotasDeProvaGuard } from './pulso/rotas-de-prova.guard.js'

/** O que o `AppModule` passa ao módulo: o logger do processo e, só no teste, o relógio e o tique do pulso (nunca vêm do ambiente). */
export interface AtividadeModuleOpcoes {
  readonly logger?: LoggerBase
  /** O relógio da recusa das rotas de prova: o do pulso da instância, não o do banco. */
  readonly relogioDoPulso?: Clock
  /** O tique do pulso, que o teste dispara à mão. */
  readonly tiqueDoPulso?: Tique
  /** O sorteio da ordem de cada aluno que começa uma prova embaralhada (RF8): o teste injeta a sequência que quer; sem ele, `crypto.randomInt`. */
  readonly sorteadorDaProva?: Sorteador
  /** Quantas instâncias da API dividem os limites de vaga do PDF dos cadernos (`config.limite.instancias`). */
  readonly instancias: number
  /** O medidor do PDF dos cadernos (prova-no-papel, 4.0) e da correção do gabarito (correcao-e-atencao, 6.0); sem ele, o global. O teste injeta o dele para ler a duração, o atraso, a recusa e as recorrigidas. */
  readonly medidor?: Meter | undefined
  /** O teto da instância e o gerador do PDF dos cadernos (prova-no-papel, 4.0): o teste os injeta; nenhum vem do ambiente. */
  readonly pdfDoPapel?: PdfDoPapelOptions | undefined
}

/** O sorteio da ordem da prova, que `forRoot` fornece (o do teste, ou o de produção). */
const SORTEADOR_DA_PROVA = Symbol('SORTEADOR_DA_PROVA')

/**
 * A atividade aplicada e a correção de objetiva (MVP, A3; D33, D46, D56): a professora aplica e encerra, o aluno
 * responde, a correção nasce pendente, a professora abre os destaques e aprova o lote com o registro da validação, e só
 * então o aluno alcança o diagnóstico. Não existe `Nota` nesta fatia.
 *
 * A conferência da função suspensa vem do `IaModule`, e o cliente do Redis de fila, do `SessaoModule`, os dois globais.
 *
 * **O pulso da API** (avaliacao-e-correcao, 2.0) mora aqui: o `PulsoService` pulsa só na instância HTTP, que o `main.ts` liga antes do `listen`
 * (`ouvirDepoisDoPrimeiroPulso`), e a `RotasDeProvaGuard` recusa com 503 as rotas de prova da instância que não pulsa.
 */
@Module({
  controllers: [AtividadeAplicadaController, MinhaAtividadeController, LoteController, DesempenhoController, AtencaoController, CorrecaoDoGabaritoController, ContestacaoController, RecusaDaContestacaoController, RespostaDiscursivaController, CorrecaoDiscursivaController],
  providers: [
    { provide: LoteReadMarker, useFactory: (cliente: Redis) => new LoteReadMarker(cliente), inject: [REDIS_LOGIN_CLIENT] },
    { provide: AtividadeAplicadaService, useFactory: (banco: Database, conferencia: FuncaoSuspensionCheck, sorteador: Sorteador) => new AtividadeAplicadaService(banco, conferencia, sorteador), inject: [DB, FuncaoSuspensionCheck, SORTEADOR_DA_PROVA] },
    { provide: ExtensaoService, useFactory: (banco: Database) => new ExtensaoService(banco), inject: [DB] },
    { provide: SegundaChamadaService, useFactory: (banco: Database, sorteador: Sorteador) => new SegundaChamadaService(banco, sorteador), inject: [DB, SORTEADOR_DA_PROVA] },
    { provide: CorrecaoService, useFactory: (banco: Database, leitura: LoteReadMarker) => new CorrecaoService(banco, leitura), inject: [DB, LoteReadMarker] },
    { provide: MinhaAtividadeService, useFactory: (banco: Database, sorteador: Sorteador) => new MinhaAtividadeService(banco, sorteador), inject: [DB, SORTEADOR_DA_PROVA] },
    { provide: CorrecaoDiscursivaService, useFactory: (banco: Database) => new CorrecaoDiscursivaService(banco), inject: [DB] },
    { provide: RespostaDiscursivaService, useFactory: (banco: Database) => new RespostaDiscursivaService(banco), inject: [DB] },
    { provide: DesempenhoService, useFactory: (banco: Database) => new DesempenhoService(banco), inject: [DB] },
    { provide: AtencaoService, useFactory: (banco: Database) => new AtencaoService(banco), inject: [DB] },
    { provide: FichaService, useFactory: (banco: Database) => new FichaService(banco), inject: [DB] },
    { provide: EvolucaoService, useFactory: (banco: Database) => new EvolucaoService(banco), inject: [DB] },
    { provide: ContestacaoService, useFactory: (banco: Database) => new ContestacaoService(banco), inject: [DB] },
    RotasDeProvaGuard,
  ],
})
export class AtividadeModule {
  static forRoot(opcoes: AtividadeModuleOpcoes): DynamicModule {
    return {
      module: AtividadeModule,
      imports: [
        ProvaNoPapelModule.forRoot({
          instancias: opcoes.instancias,
          logger: opcoes.logger,
          medidor: opcoes.medidor,
          pdf: opcoes.pdfDoPapel,
        }),
      ],
      providers: [
        { provide: SORTEADOR_DA_PROVA, useValue: opcoes.sorteadorDaProva ?? sorteadorDeProducao },
        { provide: CorrecaoDoGabaritoService, useFactory: (banco: Database, conferencia: FuncaoSuspensionCheck) => new CorrecaoDoGabaritoService(banco, conferencia, opcoes.medidor ?? globalMeter()), inject: [DB, FuncaoSuspensionCheck] },
        { provide: PulsoRepository, useFactory: (pool: DatabasePool) => new PulsoRepository(pool), inject: [DB_POOL] },
        {
          provide: PulsoService,
          useFactory: (repositorio: PulsoRepository) =>
            new PulsoService({
              repositorio,
              logger: opcoes.logger ?? createLogger({ servico: 'api' }),
              ...(opcoes.relogioDoPulso === undefined ? {} : { relogio: opcoes.relogioDoPulso }),
              ...(opcoes.tiqueDoPulso === undefined ? {} : { tique: opcoes.tiqueDoPulso }),
            }),
          inject: [PulsoRepository],
        },
      ],
    }
  }
}
