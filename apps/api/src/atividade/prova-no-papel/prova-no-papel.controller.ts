import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import { emptyOrMissingBodyRequestSchema, type EmptyBodyRequest, type FolhasResponse, type ReimpressaoResponse } from '@educa/shared'
import { Body, Controller, Get, Header, Param, Post } from '@nestjs/common'
import { ProvaNoPapelService } from './prova-no-papel.service.js'

/**
 * `/v1/atividades-aplicadas/:id/papel/*`, o lado da professora na prova no papel (prova-no-papel, 3.0; Tech Spec §4): a lista das folhas e a reimpressão. O PDF (4.0), a leitura (5.0) e o lançamento à mão (6.0) entram aqui. Todas as
 * células são `turma_vinculada`, só do professor; coordenação, rede e aluno recebem o `404` do inexistente. Toda saída leva nome ou código de folha e sai com `no-store`. O id fora do formato responde como o inexistente (`IdPipe`).
 */
@Controller('v1/atividades-aplicadas/:id/papel')
export class ProvaNoPapelController {
  constructor(private readonly provas: ProvaNoPapelService) {}

  @Get('folhas')
  @RequirePermissao('atividade_aplicada', 'ver_folhas')
  @Header('Cache-Control', 'no-store')
  folhas(@Param('id', IdPipe) atividadeAplicadaId: string): Promise<FolhasResponse> {
    return this.provas.folhas(atividadeAplicadaId)
  }

  @Post('folhas/:alunoId/reimpressao')
  @RequirePermissao('atividade_aplicada', 'imprimir')
  @Header('Cache-Control', 'no-store')
  reimprimir(
    @Param('id', IdPipe) atividadeAplicadaId: string,
    @Param('alunoId', IdPipe) alunoId: string,
    @Body(new ZodValidationPipe(emptyOrMissingBodyRequestSchema)) _corpo: EmptyBodyRequest,
  ): Promise<ReimpressaoResponse> {
    return this.provas.reimprimir(atividadeAplicadaId, alunoId)
  }
}
