import { IdPipe, RequirePermissao } from '@educa/core'
import type { AtencaoDaTurmaResponse, FichaDoAlunoResponse } from '@educa/shared'
import { Controller, Get, Header, Param } from '@nestjs/common'
import { AtencaoService } from './atencao.service.js'
import { FichaService } from './ficha.service.js'

/**
 * `GET /v1/turmas/:id/atencao` (atencao-na-turma, 3.0) e `GET /v1/turmas/:id/alunos/:alunoId/ficha` (5.0): só o professor da turma (`turma_vinculada`); coordenação e aluno são recusados pela guarda, com o 404 do
 * inexistente. As duas respostas nomeiam alunos: `no-store`.
 */
@Controller('v1/turmas')
export class AtencaoController {
  constructor(
    private readonly atencao: AtencaoService,
    private readonly ficha: FichaService,
  ) {}

  @Get(':id/atencao')
  @RequirePermissao('atencao_na_turma', 'ler')
  @Header('Cache-Control', 'no-store')
  read(@Param('id', IdPipe) turmaId: string): Promise<AtencaoDaTurmaResponse> {
    return this.atencao.read(turmaId)
  }

  @Get(':id/alunos/:alunoId/ficha')
  @RequirePermissao('atencao_na_turma', 'ler_ficha')
  @Header('Cache-Control', 'no-store')
  readFicha(@Param('id', IdPipe) turmaId: string, @Param('alunoId', IdPipe) alunoId: string): Promise<FichaDoAlunoResponse> {
    return this.ficha.read(turmaId, alunoId)
  }
}
