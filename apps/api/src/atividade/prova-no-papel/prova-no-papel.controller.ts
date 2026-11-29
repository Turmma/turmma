import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import { ErrorCode, cadernosQuerySchema, emptyOrMissingBodyRequestSchema, type CadernosQuery, type EmptyBodyRequest, type FolhasResponse, type ReimpressaoResponse } from '@educa/shared'
import { Body, Controller, Get, Header, Param, Post, Query, StreamableFile } from '@nestjs/common'
import { ProvaNoPapelService } from './prova-no-papel.service.js'

/**
 * `/v1/atividades-aplicadas/:id/papel/*`, o lado da professora na prova no papel (prova-no-papel, 3.0; Tech Spec §4): a lista das folhas, a reimpressão e o PDF dos cadernos (4.0). A leitura (5.0) e o lançamento à mão (6.0) entram aqui. Todas as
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

  /**
   * O PDF dos cadernos e das folhas (RF2 e RF3): um aluno com `?alunoId=`, ou todos os que têm folha ativa. Sai como `attachment` e com `no-store`: leva nome de aluno e código de folha, e não fica em cache de navegador nem de proxy. O `alunoId` fora do formato,
   * ou um parâmetro que a rota não conhece, responde o mesmo `404` do `alunoId` que não é desta prova. Os três limites e o `429` são do service.
   */
  @Get('cadernos.pdf')
  @RequirePermissao('atividade_aplicada', 'imprimir')
  @Header('Cache-Control', 'no-store')
  async cadernos(
    @Param('id', IdPipe) atividadeAplicadaId: string,
    @Query(new ZodValidationPipe(cadernosQuerySchema, { errorCode: ErrorCode.FOLHA_NAO_E_DESTA_PROVA })) consulta: CadernosQuery,
  ): Promise<StreamableFile> {
    const { nome, bytes } = await this.provas.cadernos(atividadeAplicadaId, consulta.alunoId)
    return new StreamableFile(bytes, { type: 'application/pdf', disposition: `attachment; filename="${nome}"`, length: bytes.length })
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
