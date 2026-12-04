import { ContestacaoRateLimit, IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import {
  contestarQuestaoRequestSchema,
  recusarContestacaoRequestSchema,
  type ContestacaoDoAluno,
  type ContestacaoRecusadaResponse,
  type ContestarQuestaoRequest,
  type ListaDeContestacoesResponse,
  type RecusarContestacaoRequest,
} from '@educa/shared'
import { Body, Controller, Get, Header, HttpCode, HttpStatus, Param, Post } from '@nestjs/common'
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

  /** `GET …/contestacoes` (8.0; PRD, RF4): as da aplicação, para o professor da turma e da disciplina (`contestacao.ler`, `turma_vinculada`). Sai com `no-store`: traz nome de aluno. */
  @Get(':id/contestacoes')
  @RequirePermissao('contestacao', 'ler')
  @Header('Cache-Control', 'no-store')
  list(@Param('id', IdPipe) id: string): Promise<ListaDeContestacoesResponse> {
    return this.contestacoes.list(id)
  }
}

/**
 * `POST /v1/contestacoes/:id/recusar` (correcao-e-atencao, 8.0; PRD, RF4; Tech Spec, seções 4 e 5.6): o professor da turma recusa a contestação aberta, com justificativa que o aluno lê (`contestacao.recusar`, `turma_vinculada`). Fora do alcance, `NAO_ENCONTRADO`; a já decidida, `CONTESTACAO_JA_DECIDIDA`.
 */
@Controller('v1/contestacoes')
export class RecusaDaContestacaoController {
  constructor(private readonly contestacoes: ContestacaoService) {}

  @Post(':id/recusar')
  @RequirePermissao('contestacao', 'recusar')
  @HttpCode(HttpStatus.OK)
  @Header('Cache-Control', 'no-store')
  recusar(@Param('id', IdPipe) id: string, @Body(new ZodValidationPipe(recusarContestacaoRequestSchema)) pedido: RecusarContestacaoRequest): Promise<ContestacaoRecusadaResponse> {
    return this.contestacoes.recusar(id, pedido)
  }
}
