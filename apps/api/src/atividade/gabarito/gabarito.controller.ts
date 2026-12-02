import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import { corrigirGabaritoRequestSchema, type CorrigirGabaritoRequest, type GabaritoCorrigidoResponse, type GabaritoLidoResponse } from '@educa/shared'
import { Body, Controller, Get, Header, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
import { CorrecaoDoGabaritoService } from './gabarito.service.js'

/**
 * `GET` e `POST /v1/atividades-aplicadas/:id/gabarito` (correcao-e-atencao, 6.0; PRD, RF2; Tech Spec, seção 4). As células `gabarito.ler` e `gabarito.corrigir` são `turma_vinculada`, só do professor; fora do
 * alcance (outra escola, outro ano, sem vínculo na turma e na disciplina), `NAO_ENCONTRADO`, antes de qualquer conferência do valor.
 */
@Controller('v1/atividades-aplicadas')
export class CorrecaoDoGabaritoController {
  constructor(private readonly gabaritos: CorrecaoDoGabaritoService) {}

  @Get(':id/gabarito')
  @RequirePermissao('gabarito', 'ler')
  @Header('Cache-Control', 'no-store')
  read(@Param('id', IdPipe) id: string): Promise<GabaritoLidoResponse> {
    return this.gabaritos.read(id)
  }

  @Post(':id/gabarito')
  @RequirePermissao('gabarito', 'corrigir')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  corrigir(@Param('id', IdPipe) id: string, @Body(new ZodValidationPipe(corrigirGabaritoRequestSchema)) pedido: CorrigirGabaritoRequest): Promise<GabaritoCorrigidoResponse> {
    return this.gabaritos.corrigir(id, pedido)
  }
}
