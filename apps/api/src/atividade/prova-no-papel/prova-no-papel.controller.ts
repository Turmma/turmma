import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import { ErrorCode, cadernosQuerySchema, codigoDaFolhaSchema, emptyOrMissingBodyRequestSchema, lerFolhaRequestSchema, type CadernosQuery, type CodigoDaFolha, type EmptyBodyRequest, type FolhasResponse, type LerFolhaLido, type LeituraResponse, type ReimpressaoResponse } from '@educa/shared'
import { Body, Controller, Get, Header, Param, Post, Put, Query, StreamableFile } from '@nestjs/common'
import { ProvaNoPapelService } from './prova-no-papel.service.js'

/**
 * `/v1/atividades-aplicadas/:id/papel/*`, o lado da professora na prova no papel (prova-no-papel, 3.0; Tech Spec §4): a lista das folhas, a reimpressão e o PDF dos cadernos (4.0) e a leitura da folha (5.0). O lançamento à mão (6.0) entra aqui. Todas as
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

  /**
   * `PUT …/papel/leituras/:codigo` (RF6, RF7 e RF11): as marcas de uma folha lida, na posição do caderno. O `codigo` fora do formato responde o mesmo `404` do código que não é desta prova, como o `alunoId` do PDF: nenhuma resposta diz se o formato
   * ou o código estava errado. O corpo é estrito (sem imagem, sem campo a mais) e o autor é a sessão, nunca o corpo. O `409` leva as marcas já gravadas.
   */
  @Put('leituras/:codigo')
  @RequirePermissao('atividade_aplicada', 'ler_folha')
  @Header('Cache-Control', 'no-store')
  readFolha(
    @Param('id', IdPipe) atividadeAplicadaId: string,
    @Param('codigo', new ZodValidationPipe(codigoDaFolhaSchema, { errorCode: ErrorCode.FOLHA_NAO_E_DESTA_PROVA })) codigo: CodigoDaFolha,
    @Body(new ZodValidationPipe(lerFolhaRequestSchema)) corpo: LerFolhaLido,
  ): Promise<LeituraResponse> {
    return this.provas.readFolha(atividadeAplicadaId, codigo, corpo)
  }
}
