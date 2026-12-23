import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import {
  conversaDoAssistenteQuerySchema,
  conversasDoAssistenteQuerySchema,
  mensagemAoAssistenteRequestSchema,
  renomearConversaRequestSchema,
  type ConversaDoAssistenteQuery,
  type MensagemAoAssistenteRequest,
  type ConversaDoAssistenteResponse,
  type ConversasDoAssistenteQuery,
  type ConversasDoAssistenteResponse,
  type MensagemAceitaResponse,
  type MensagensDaConversaResponse,
  type RenomearConversaRequest,
  type RenomearConversaResponse,
} from '@educa/shared'
import { Body, Controller, Delete, Get, Header, HttpCode, HttpStatus, Param, Patch, Post, Query } from '@nestjs/common'
import { AssistenteService } from './assistente.service.js'

/**
 * `/v1/assistente` (MVP, A2; D18): a conversa do professor com o Assistente de ensino. As células são `próprio`, só do
 * professor: a guarda responde a coordenação e ao aluno `NAO_ENCONTRADO`, como ao que não existe (regra 10, item 6), e
 * não existe rota que leia a conversa de outra pessoa (regra 70, item 8). O corpo e a consulta passam pelo contrato
 * estrito: `escolaId`, `usuarioId` ou qualquer campo a mais é `ENTRADA_INVALIDA`. A conversa sai com `no-store`.
 */
@Controller('v1/assistente')
export class AssistenteController {
  constructor(private readonly assistente: AssistenteService) {}

  @Get('conversa')
  @RequirePermissao('assistente', 'ler_conversa')
  @Header('Cache-Control', 'no-store')
  conversa(@Query(new ZodValidationPipe(conversaDoAssistenteQuerySchema)) consulta: ConversaDoAssistenteQuery): Promise<ConversaDoAssistenteResponse> {
    return this.assistente.conversa(consulta)
  }

  @Get('conversas')
  @RequirePermissao('assistente', 'listar_conversas')
  @Header('Cache-Control', 'no-store')
  conversas(@Query(new ZodValidationPipe(conversasDoAssistenteQuerySchema)) consulta: ConversasDoAssistenteQuery): Promise<ConversasDoAssistenteResponse> {
    return this.assistente.conversas(consulta)
  }

  @Get('conversas/:id/mensagens')
  @RequirePermissao('assistente', 'ler_conversa')
  @Header('Cache-Control', 'no-store')
  mensagens(@Param('id', IdPipe) conversaId: string, @Query(new ZodValidationPipe(conversaDoAssistenteQuerySchema)) consulta: ConversaDoAssistenteQuery): Promise<MensagensDaConversaResponse> {
    return this.assistente.mensagens(conversaId, consulta)
  }

  @Patch('conversas/:id')
  @RequirePermissao('assistente', 'gerir_conversa')
  @Header('Cache-Control', 'no-store')
  renomear(@Param('id', IdPipe) conversaId: string, @Body(new ZodValidationPipe(renomearConversaRequestSchema)) pedido: RenomearConversaRequest): Promise<RenomearConversaResponse> {
    return this.assistente.renomear(conversaId, pedido)
  }

  @Delete('conversas/:id')
  @RequirePermissao('assistente', 'gerir_conversa')
  @HttpCode(HttpStatus.NO_CONTENT)
  delete(@Param('id', IdPipe) conversaId: string): Promise<void> {
    return this.assistente.delete(conversaId)
  }

  @Post('mensagens')
  @RequirePermissao('assistente', 'enviar_mensagem')
  @HttpCode(HttpStatus.ACCEPTED)
  send(@Body(new ZodValidationPipe(mensagemAoAssistenteRequestSchema)) pedido: MensagemAoAssistenteRequest): Promise<MensagemAceitaResponse> {
    return this.assistente.send(pedido)
  }
}
