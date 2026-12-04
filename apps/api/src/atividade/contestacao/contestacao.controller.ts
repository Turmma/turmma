import { ContestacaoRateLimit, IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import { contestarQuestaoRequestSchema, type ContestacaoDoAluno, type ContestarQuestaoRequest } from '@educa/shared'
import { Body, Controller, Header, Param, Post } from '@nestjs/common'
import { ContestacaoService } from './contestacao.service.js'

/**
 * `POST /v1/atividades-aplicadas/:id/contestacoes` (correcao-e-atencao, 7.0; PRD, RF3; Tech Spec, seção 4): o aluno contesta uma questão. A célula `minha_atividade.contestar` é `proprio`, só do aluno; fora do alcance, `NAO_ENCONTRADO`, antes de
 * qualquer conferência do valor. Não é rota de prova: o pulso não a recusa. Conta no balde próprio de 30 por minuto por aluno (`rl:contestacao`), além do limite geral, por usuário e por escola, nunca por IP (regra 80, item 1). Sai com `no-store`:
 * é dado do aluno, num computador que a turma divide.
 */
@Controller('v1/atividades-aplicadas')
export class ContestacaoController {
  constructor(private readonly contestacoes: ContestacaoService) {}

  @Post(':id/contestacoes')
  @ContestacaoRateLimit()
  @RequirePermissao('minha_atividade', 'contestar')
  @Header('Cache-Control', 'no-store')
  contestar(@Param('id', IdPipe) id: string, @Body(new ZodValidationPipe(contestarQuestaoRequestSchema)) pedido: ContestarQuestaoRequest): Promise<ContestacaoDoAluno> {
    return this.contestacoes.contestar(id, pedido)
  }
}
