import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import { ErrorCode, escreverRespostaDiscursivaRequestSchema, questaoDoCaminhoSchema, type EscreverRespostaDiscursivaRequest, type RespostaDiscursivaSalvaResponse } from '@educa/shared'
import { Body, Controller, Header, Param, Put, UseGuards } from '@nestjs/common'
import { RotasDeProvaGuard } from '../pulso/rotas-de-prova.guard.js'
import { RespostaDiscursivaService } from './resposta-discursiva.service.js'

/**
 * `PUT /v1/atividades-aplicadas/:id/discursivas/:numero` (discursiva-e-redacao, 5.0; RF8): o texto do **próprio** aluno (`proprio`; professor e coordenação são recusados pela guarda). É **rota de prova** (`RotasDeProvaGuard`):
 * a instância que não pulsa a recusa com 503 antes de ler ou gravar. O `numero` fora do formato responde como o inexistente, como a `questao` da objetiva. O limite de requisições é o geral, por usuário e por escola
 * (regra 80, item 1).
 */
@Controller('v1')
export class RespostaDiscursivaController {
  constructor(private readonly respostas: RespostaDiscursivaService) {}

  @Put('atividades-aplicadas/:id/discursivas/:numero')
  @UseGuards(RotasDeProvaGuard)
  @RequirePermissao('minha_atividade', 'escrever_discursiva')
  @Header('Cache-Control', 'no-store')
  escrever(
    @Param('id', IdPipe) atividadeAplicadaId: string,
    @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
    @Body(new ZodValidationPipe(escreverRespostaDiscursivaRequestSchema)) pedido: EscreverRespostaDiscursivaRequest,
  ): Promise<RespostaDiscursivaSalvaResponse> {
    return this.respostas.escrever(atividadeAplicadaId, numero, pedido)
  }
}
