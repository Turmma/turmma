import type { Database } from '@educa/core'
import { Module } from '@nestjs/common'
import { DB } from '../../database.module.js'
import { ProvaNoPapelController } from './prova-no-papel.controller.js'
import { ProvaNoPapelService } from './prova-no-papel.service.js'

/** A prova no papel, do lado das folhas (prova-no-papel, 3.0; D83): a lista, a reimpressão e, nas tarefas seguintes, o PDF, a leitura e o lançamento à mão. O `AtividadeModule` o importa. */
@Module({
  controllers: [ProvaNoPapelController],
  providers: [{ provide: ProvaNoPapelService, useFactory: (banco: Database) => new ProvaNoPapelService(banco), inject: [DB] }],
})
export class ProvaNoPapelModule {}
