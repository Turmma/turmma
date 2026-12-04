import { contestacaoDeQuestao, requestSessao, requireAnoEmCurso, requireEscolaId, type Database, type DatabaseTransaction } from '@educa/core'
import type { EstadoDeContestacao } from '@educa/shared'
import { sql } from 'drizzle-orm'

/** A correção do gabarito que atende a contestação que nasce `aceita`: o registro e quem o fez, que assina a decisão. */
export interface CorrecaoQueAceita {
  readonly id: string
  readonly corrigidoPor: string
}

export interface NovaContestacao {
  readonly atividadeAplicadaId: string
  readonly questao: number
  readonly alternativa: number
  /** Presente quando o gabarito já foi corrigido para a alternativa marcada: a contestação nasce decidida. */
  readonly aceitaPela?: CorrecaoQueAceita
}

export interface ContestacaoGravada {
  readonly estado: EstadoDeContestacao
  readonly criadaEm: Date
  readonly decididaEm: Date | null
}

/**
 * A contestação do aluno (correcao-e-atencao, 7.0; Tech Spec, seções 3, 5.5 e 6). **Escola e ano são os do contexto e o aluno é o da sessão**, nunca de argumento (regra 10, item 3). O alcance (a turma dele) é conferido por quem chama, antes
 * (`MinhaAtividadeRepository`), e o banco ainda exige a tentativa do aluno na aplicação, na mesma escola e ano. Nenhuma coluna guarda texto do aluno.
 */
export class ContestacaoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /**
   * Grava a contestação, **uma por aluno, aplicação e questão** (`on conflict do nothing`: o clique duplo e a outra aba gravam uma linha só; regra 80, item 7). Sem linha gravada, `undefined`: a questão já estava contestada, e a primeira fica como está.
   * A que nasce aceita é ligada à correção e assinada **pelo autor dela**, com o `now()` da transação, também se ele foi eliminado: nunca o usuário da sessão (o gatilho da 0074 recusa outro).
   */
  async save({ atividadeAplicadaId, questao, alternativa, aceitaPela }: NovaContestacao): Promise<ContestacaoGravada | undefined> {
    const [gravada] = await this.banco
      .insert(contestacaoDeQuestao)
      .values({
        escolaId: requireEscolaId(),
        anoLetivoId: requireAnoEmCurso(),
        atividadeAplicadaId,
        alunoId: requestSessao().usuarioId,
        questao,
        alternativa,
        ...(aceitaPela === undefined ? {} : { estado: 'aceita' as const, gabaritoCorrigidoId: aceitaPela.id, decididaPor: aceitaPela.corrigidoPor, decididaEm: sql`now()` }),
      })
      .onConflictDoNothing({ target: [contestacaoDeQuestao.escolaId, contestacaoDeQuestao.atividadeAplicadaId, contestacaoDeQuestao.alunoId, contestacaoDeQuestao.questao] })
      .returning({ estado: contestacaoDeQuestao.estado, criadaEm: contestacaoDeQuestao.criadaEm, decididaEm: contestacaoDeQuestao.decididaEm })
    return gravada
  }
}
