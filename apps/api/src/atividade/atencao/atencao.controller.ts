import { IdPipe, RequirePermissao } from '@educa/core'
import type { AtencaoDaTurmaResponse } from '@educa/shared'
import { Controller, Get, Header, Param } from '@nestjs/common'
import { AtencaoService } from './atencao.service.js'

/**
 * `GET /v1/turmas/:id/atencao` (atencao-na-turma, 3.0): só o professor da turma (`turma_vinculada`); coordenação e aluno são recusados pela guarda, com o 404 do inexistente. A resposta nomeia
 * alunos: `no-store`.
 */
@Controller('v1/turmas')
export class AtencaoController {
  constructor(private readonly atencao: AtencaoService) {}

  @Get(':id/atencao')
  @RequirePermissao('atencao_na_turma', 'ler')
  @Header('Cache-Control', 'no-store')
  read(@Param('id', IdPipe) turmaId: string): Promise<AtencaoDaTurmaResponse> {
    return this.atencao.read(turmaId)
  }
}
