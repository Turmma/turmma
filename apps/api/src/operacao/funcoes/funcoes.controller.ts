import { IdPipe, ZodValidationPipe } from '@educa/core'
import {
  ErrorCode,
  chaveDeFuncaoSchema,
  operadorEmptyBodyRequestSchema,
  suspenderPelaTurmmaRequestSchema,
  type ChaveDeFuncao,
  type FuncaoDaEscolaNaOperacao,
  type FuncaoDaOperacao,
  type FuncoesDaOperacaoResponse,
  type FuncoesDaEscolaNaOperacaoResponse,
  type OperadorEmptyBodyRequest,
  type SuspenderPelaTurmmaRequest,
} from '@educa/shared'
import { Body, Controller, Get, Header, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common'
import { OperacaoRoute } from '../decorators.js'
import { FuncoesDaOperacaoService } from './funcoes.service.js'

/** A `:chave` da rota. Fora do catálogo, nenhuma função existe assim: responde como o inexistente (regra 10, item 6). */
const pipeDaChave = new ZodValidationPipe(chaveDeFuncaoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })

/**
 * A suspensão da Turmma numa escola (agentes, 3.0; Tech Spec, seção 4): `GET /v1/operacao/escolas/:id/funcoes`, `POST …/funcoes/:chave/suspender` e `POST …/funcoes/:chave/retomar`. Todas `@OperacaoRoute` (a
 * `OperadorGuard`, o segundo fator e o limite `rl:op:{sub}`), com `no-store`. O corpo do `suspender` é o contrato estrito de `packages/shared` (só o motivo, de lista fechada): campo a mais, como `autor`, é
 * `ENTRADA_INVALIDA` antes de qualquer leitura ou escrita. O `:id` que não é UUID e a `:chave` fora do catálogo respondem como o inexistente.
 */
@Controller('v1/operacao')
export class FuncoesDaOperacaoController {
  constructor(@Inject(FuncoesDaOperacaoService) private readonly funcoes: FuncoesDaOperacaoService) {}

  // Em todas as escolas (agentes, 4.0): `GET /v1/operacao/funcoes`, `POST …/funcoes/:chave/suspender` e `…/retomar`. Os mesmos guards, o mesmo `no-store`, o mesmo corpo estrito e o mesmo `NAO_ENCONTRADO`.
  @Get('funcoes')
  @OperacaoRoute()
  @Header('Cache-Control', 'no-store')
  funcoesEmTodas(): Promise<FuncoesDaOperacaoResponse> {
    return this.funcoes.funcoesEmTodas()
  }

  @Post('funcoes/:chave/suspender')
  @OperacaoRoute()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  suspenderEmTodas(
    @Param('chave', pipeDaChave) chave: ChaveDeFuncao,
    @Body(new ZodValidationPipe(suspenderPelaTurmmaRequestSchema)) pedido: SuspenderPelaTurmmaRequest,
  ): Promise<FuncaoDaOperacao> {
    return this.funcoes.suspenderEmTodas(chave, pedido)
  }

  @Post('funcoes/:chave/retomar')
  @OperacaoRoute()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  retomarEmTodas(
    @Param('chave', pipeDaChave) chave: ChaveDeFuncao,
    // Retomar não tem campo: sem corpo, ou `{}`. Qualquer campo, como `autor`, é `ENTRADA_INVALIDA`.
    @Body(new ZodValidationPipe(operadorEmptyBodyRequestSchema.default({}))) _corpo: OperadorEmptyBodyRequest,
  ): Promise<FuncaoDaOperacao> {
    return this.funcoes.retomarEmTodas(chave)
  }

  @Get('escolas/:id/funcoes')
  @OperacaoRoute()
  @Header('Cache-Control', 'no-store')
  funcoesDaEscola(@Param('id', IdPipe) escolaId: string): Promise<FuncoesDaEscolaNaOperacaoResponse> {
    return this.funcoes.funcoesDaEscola(escolaId)
  }

  @Post('escolas/:id/funcoes/:chave/suspender')
  @OperacaoRoute()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  suspender(
    @Param('id', IdPipe) escolaId: string,
    @Param('chave', pipeDaChave) chave: ChaveDeFuncao,
    @Body(new ZodValidationPipe(suspenderPelaTurmmaRequestSchema)) pedido: SuspenderPelaTurmmaRequest,
  ): Promise<FuncaoDaEscolaNaOperacao> {
    return this.funcoes.suspender(escolaId, chave, pedido)
  }

  @Post('escolas/:id/funcoes/:chave/retomar')
  @OperacaoRoute()
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  retomar(
    @Param('id', IdPipe) escolaId: string,
    @Param('chave', pipeDaChave) chave: ChaveDeFuncao,
    // Retomar não tem campo: sem corpo (o Express 5 deixa `req.body` indefinido), ou `{}`. Qualquer campo, como `autor`, é `ENTRADA_INVALIDA`.
    @Body(new ZodValidationPipe(operadorEmptyBodyRequestSchema.default({}))) _corpo: OperadorEmptyBodyRequest,
  ): Promise<FuncaoDaEscolaNaOperacao> {
    return this.funcoes.retomar(escolaId, chave)
  }
}
