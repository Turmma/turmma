import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import {
  ErrorCode,
  corrigirRespostaDiscursivaRequestSchema,
  questaoDoCaminhoSchema,
  refDaRespostaSchema,
  type CorrigirRespostaDiscursivaRequest,
  type RespostaCorrigidaResponse,
  type RespostasDiscursivasResponse,
} from '@educa/shared'
import { Body, Controller, Get, Header, Param, Put } from '@nestjs/common'
import { CorrecaoDiscursivaService } from './correcao-discursiva.service.js'

/**
 * As respostas da discursiva e da redação, para o professor corrigir (discursiva-e-redacao, 7.0; RF11 a RF14): `GET …/discursivas/:numero/respostas` lista a turma que abriu a prova, na ordem da `ref`, e `PUT …/respostas/:ref` grava o nível de cada
 * critério e a devolutiva. As duas são do professor da turma e da disciplina (`turma_vinculada`); o aluno e a coordenação recebem o 404 do inexistente. O `numero` fora do formato responde como o inexistente, e a `ref` que não é de ninguém, e a malformada também (o pipe dela responde o mesmo 404), não acha nenhuma resposta. Corpo e resposta nunca levam
 * aluno na correção cega, e nenhuma delas chama IA (D55).
 */
@Controller('v1/atividades-aplicadas')
export class CorrecaoDiscursivaController {
  constructor(private readonly correcoes: CorrecaoDiscursivaService) {}

  @Get(':id/discursivas/:numero/respostas')
  @RequirePermissao('correcao', 'ler_discursivas')
  @Header('Cache-Control', 'no-store')
  read(
    @Param('id', IdPipe) id: string,
    @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
  ): Promise<RespostasDiscursivasResponse> {
    return this.correcoes.read(id, numero)
  }

  @Put(':id/discursivas/:numero/respostas/:ref')
  @RequirePermissao('correcao', 'corrigir_discursiva')
  @Header('Cache-Control', 'no-store')
  corrigir(
    @Param('id', IdPipe) id: string,
    @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
    @Param('ref', new ZodValidationPipe(refDaRespostaSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) ref: string,
    @Body(new ZodValidationPipe(corrigirRespostaDiscursivaRequestSchema)) pedido: CorrigirRespostaDiscursivaRequest,
  ): Promise<RespostaCorrigidaResponse> {
    return this.correcoes.corrigir(id, numero, ref, pedido)
  }
}
