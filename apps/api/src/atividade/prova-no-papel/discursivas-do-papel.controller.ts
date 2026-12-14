import { IdPipe, RequirePermissao, ZodValidationPipe } from '@educa/core'
import {
  ErrorCode,
  lancarDiscursivaRequestSchema,
  questaoDoCaminhoSchema,
  type CorrecaoDaDiscursivaNoPapel,
  type DiscursivasDoAlunoNoPapelResponse,
  type LancarDiscursivaRequest,
} from '@educa/shared'
import { Body, Controller, Get, Header, Param, Put } from '@nestjs/common'
import { DiscursivasDoPapelService } from './discursivas-do-papel.service.js'

/**
 * `/v1/atividades-aplicadas/:id/papel/alunos/:alunoId/discursivas` (assistente-e-papel-na-discursiva, 7.0; RF5; Tech Spec §4): ler e lançar o nível e a devolutiva das discursivas de um aluno. Só o professor da turma e da disciplina
 * (`turma_vinculada`); a coordenação, a rede e o aluno recebem o `404` do inexistente, como o id e o `numero` fora do formato. O corpo é estrito (sem texto de aluno, sem autor: o autor é a sessão) e a saída leva nome, com `no-store`.
 */
@Controller('v1/atividades-aplicadas/:id/papel/alunos/:alunoId/discursivas')
export class DiscursivasDoPapelController {
  constructor(private readonly discursivas: DiscursivasDoPapelService) {}

  @Get()
  @RequirePermissao('atividade_aplicada', 'ver_folhas')
  @Header('Cache-Control', 'no-store')
  read(@Param('id', IdPipe) id: string, @Param('alunoId', IdPipe) alunoId: string): Promise<DiscursivasDoAlunoNoPapelResponse> {
    return this.discursivas.read(id, alunoId)
  }

  @Put(':numero')
  @RequirePermissao('atividade_aplicada', 'lancar')
  @Header('Cache-Control', 'no-store')
  lancar(
    @Param('id', IdPipe) id: string,
    @Param('alunoId', IdPipe) alunoId: string,
    @Param('numero', new ZodValidationPipe(questaoDoCaminhoSchema, { errorCode: ErrorCode.NAO_ENCONTRADO })) numero: number,
    @Body(new ZodValidationPipe(lancarDiscursivaRequestSchema)) pedido: LancarDiscursivaRequest,
  ): Promise<CorrecaoDaDiscursivaNoPapel> {
    return this.discursivas.lancar(id, alunoId, numero, pedido)
  }
}
