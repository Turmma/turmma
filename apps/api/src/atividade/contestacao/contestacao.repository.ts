import { atividadeAplicada, contestacaoDeQuestao, requestSessao, requireAnoEmCurso, requireEscolaId, usuario, type Database, type DatabaseTransaction } from '@educa/core'
import { MAXIMO_DE_CONTESTACOES_POR_APLICACAO, type AbertasDaQuestao, type EstadoDeContestacao } from '@educa/shared'
import { and, asc, eq, sql, type SQL } from 'drizzle-orm'
import { comVinculoConfirmadoDoProfessor, disciplinaDoArtefato } from '../../assistente/turma-do-professor.repository.js'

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

/** A contestação como o diagnóstico do aluno a lê: **sem quem decidiu** e sem a ligação com a correção (D85). */
export interface ContestacaoDoAlunoLida extends ContestacaoGravada {
  readonly questao: number
  readonly alternativa: number
  readonly justificativa: string | null
}

/** A contestação como a professora da turma a lê: com o aluno, e sem quem decidiu. */
export interface ContestacaoDaTurmaLida extends ContestacaoDoAlunoLida {
  readonly id: string
  readonly alunoId: string
  readonly nome: string
}

/** A contestação achada no alcance da professora, antes da decisão: de que aplicação e de que aluno é. */
export interface ContestacaoNoAlcance {
  readonly id: string
  readonly atividadeAplicadaId: string
  readonly alunoId: string
  readonly nome: string
  readonly questao: number
  readonly alternativa: number
  readonly criadaEm: Date
}

export interface RecusaGravada {
  readonly estado: EstadoDeContestacao
  readonly justificativa: string | null
  readonly decididaEm: Date | null
}

const colunasDoAluno = {
  questao: contestacaoDeQuestao.questao,
  alternativa: contestacaoDeQuestao.alternativa,
  estado: contestacaoDeQuestao.estado,
  justificativa: contestacaoDeQuestao.justificativa,
  criadaEm: contestacaoDeQuestao.criadaEm,
  decididaEm: contestacaoDeQuestao.decididaEm,
}

const alunoDaContestacao = and(eq(usuario.escolaId, contestacaoDeQuestao.escolaId), eq(usuario.id, contestacaoDeQuestao.alunoId))

/**
 * A contestação do aluno (correcao-e-atencao, 7.0 e 8.0; Tech Spec, seções 3, 4, 5.5, 5.6 e 6). **Escola e ano são os do contexto, em toda consulta**, e o aluno, quando é dele que se trata, é o da sessão: nunca de argumento (regra 10, item 3). O alcance é conferido por quem chama,
 * antes: a turma do aluno (`MinhaAtividadeRepository`) ou a aplicação da professora (`CorrecaoDoGabaritoRepository.aplicacaoNoAlcance`). Só `noAlcance`, que parte do id da contestação, confere o vínculo aqui. Ao gravar, o banco ainda exige a tentativa do aluno na aplicação, na mesma escola e ano.
 * Nenhuma coluna guarda texto do aluno.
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

  #daAplicacao(atividadeAplicadaId: string): SQL | undefined {
    return and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.atividadeAplicadaId, atividadeAplicadaId))
  }

  /** As contestações **do aluno da sessão** na aplicação, no máximo uma por questão. */
  async doAlunoDaSessao(atividadeAplicadaId: string): Promise<ContestacaoDoAlunoLida[]> {
    return this.banco
      .select(colunasDoAluno)
      .from(contestacaoDeQuestao)
      .where(and(this.#daAplicacao(atividadeAplicadaId), eq(contestacaoDeQuestao.alunoId, requestSessao().usuarioId)))
  }

  /** **Pública só para o `EXPLAIN` do teste de integração** medir a consulta que roda. Não confere quem pede: em produção ninguém a chama de fora, quem precisa da lista usa `daTurma`, depois de conferir o alcance. */
  consultaDaTurma(atividadeAplicadaId: string) {
    return this.banco
      .select({ id: contestacaoDeQuestao.id, alunoId: contestacaoDeQuestao.alunoId, nome: usuario.nome, ...colunasDoAluno })
      .from(contestacaoDeQuestao)
      .innerJoin(usuario, alunoDaContestacao)
      .where(this.#daAplicacao(atividadeAplicadaId))
      .orderBy(sql`${contestacaoDeQuestao.estado} <> 'aberta'`, asc(contestacaoDeQuestao.questao), asc(usuario.nome), asc(contestacaoDeQuestao.id))
      .limit(MAXIMO_DE_CONTESTACOES_POR_APLICACAO)
  }

  /**
   * As contestações da aplicação, com o nome do aluno, **sem página** e até o teto do contrato (35 alunos por 20 questões). **As abertas vêm primeiro**: na turma que passe do teto, o que fica de fora é o já decidido, e a aberta nunca some da lista da professora enquanto houver decidida no lugar dela.
   * Dentro de cada grupo, por questão, nome e id. Não confere quem pede: o service confere o alcance antes.
   */
  async daTurma(atividadeAplicadaId: string): Promise<ContestacaoDaTurmaLida[]> {
    return this.consultaDaTurma(atividadeAplicadaId)
  }

  /** **Pública só para o `EXPLAIN` do teste de integração** medir a consulta que roda. Não confere quem pede: em produção ninguém a chama de fora, quem precisa da contagem usa `abertasPorQuestao`, depois de conferir o alcance. */
  consultaDasAbertas(atividadeAplicadaId: string) {
    return this.banco
      .select({ questao: contestacaoDeQuestao.questao, abertas: sql<number>`count(*)::int` })
      .from(contestacaoDeQuestao)
      .where(and(this.#daAplicacao(atividadeAplicadaId), eq(contestacaoDeQuestao.estado, 'aberta')))
      .groupBy(contestacaoDeQuestao.questao)
      .orderBy(asc(contestacaoDeQuestao.questao))
  }

  /** Quantas contestações **abertas** cada questão tem nesta aplicação, só a contagem: sem aluno. A questão sem aberta não vem. */
  async abertasPorQuestao(atividadeAplicadaId: string): Promise<AbertasDaQuestao[]> {
    return this.consultaDasAbertas(atividadeAplicadaId)
  }

  /**
   * A contestação com esse id, se a aplicação dela está no alcance da professora do contexto (vínculo `confirmado` na turma e na disciplina; regra 10, item 4). A de outra escola, de outro ano, de outra turma, de outra disciplina e a inexistente não são achadas. Em qualquer estado:
   * quem decide se ainda pode ser recusada é o `update`.
   */
  async noAlcance(contestacaoId: string): Promise<ContestacaoNoAlcance | undefined> {
    const [linha] = await this.banco
      .select({ id: contestacaoDeQuestao.id, atividadeAplicadaId: contestacaoDeQuestao.atividadeAplicadaId, alunoId: contestacaoDeQuestao.alunoId, nome: usuario.nome, questao: contestacaoDeQuestao.questao, alternativa: contestacaoDeQuestao.alternativa, criadaEm: contestacaoDeQuestao.criadaEm })
      .from(contestacaoDeQuestao)
      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
      .innerJoin(usuario, alunoDaContestacao)
      .where(
        and(
          eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
          eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
          eq(contestacaoDeQuestao.id, contestacaoId),
          comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
        ),
      )
    return linha
  }

  /**
   * `aberta` → `recusada`, com a pessoa da sessão, o `now()` da transação e a justificativa. **O `estado = 'aberta'` está no próprio `update`** (regra 80, item 7): a aceita, a já recusada, o segundo clique e a correção do gabarito que chegou antes não mudam, e a resposta é `undefined`. Não confere a professora: o service chama depois de `noAlcance`.
   */
  async recusar(contestacaoId: string, justificativa: string): Promise<RecusaGravada | undefined> {
    const [linha] = await this.banco
      .update(contestacaoDeQuestao)
      .set({ estado: 'recusada', decididaPor: requestSessao().usuarioId, decididaEm: sql`now()`, justificativa })
      .where(
        and(
          eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
          eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
          eq(contestacaoDeQuestao.id, contestacaoId),
          eq(contestacaoDeQuestao.estado, 'aberta'),
        ),
      )
      .returning({ estado: contestacaoDeQuestao.estado, justificativa: contestacaoDeQuestao.justificativa, decididaEm: contestacaoDeQuestao.decididaEm })
    return linha
  }
}
