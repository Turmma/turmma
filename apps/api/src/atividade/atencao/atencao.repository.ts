import { artefato, atividadeAplicada, correcao, entrega, extensaoDeTempo, requireAnoEmCurso, requireEscolaId, tentativaAtividade, usuario, vinculo, type AcertoNaAtividade, type AplicacaoDaAtividade, type Database, type DatabaseTransaction, type TentativaDoEnvio } from '@educa/core'
import type { ExtensaoDoLimite } from '@educa/shared'
import { and, asc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

/** Um aluno que está na turma agora, com o instante em que o vínculo atual dele começou. */
export interface AlunoDaTurma {
  readonly alunoId: string
  readonly nome: string
  readonly desde: Date
}

/** Uma aplicação de uma atividade à turma. `atividadeId` e `titulo` são os do artefato original, o que a adaptada também traz. */
export interface AplicacaoDaTurma extends AplicacaoDaAtividade {
  readonly id: string
  readonly titulo: string
  readonly encerradaEm: Date | null
}

/** A tentativa de um aluno numa aplicação, com o que `envioDaTentativa` pede para dizer se ela é entrega, e o começo e o limite base, de onde sai o limite efetivo. */
export interface TentativaDaTurma extends TentativaDoEnvio {
  readonly alunoId: string
  readonly atividadeAplicadaId: string
  readonly iniciadaEm: Date
  /** `limite_base_em`: nulo quando a aplicação não tem janela, e então a tentativa não tem limite. */
  readonly limiteBaseEm: Date | null
}

/** Uma extensão de tempo de uma aplicação: de um aluno, ou da turma inteira (`alunoId` nulo). */
export interface ExtensaoDaAplicacao extends ExtensaoDoLimite {
  readonly atividadeAplicadaId: string
}

const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))
/** A atividade é o artefato original: o da versão adaptada aponta para ele em `origem_id`. */
const idDaAtividade = sql<string>`coalesce(${artefato.origemId}, ${artefato.id})`

/**
 * Os fatos de "Atenção na turma" (atencao-na-turma, 3.0; Tech Spec, seção 5, passo 1; D88), na escola e no ano letivo do contexto: quem está na turma, o que foi aplicado a ela, o acerto
 * dos lotes **aprovados**, as tentativas e as extensões de tempo. Quem pode ler é decidido antes, por `disciplinasDaProfessora`; as leituras daqui recebem as disciplinas, ou os ids das aplicações que `aplicacoes` devolveu, e não conferem quem pede.
 * Nenhuma lê o Tutor nem a saída da aba (D88; regra 70, item 7).
 */
export class AtencaoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /**
   * Os alunos da turma agora: vínculo de aluno `confirmado`, de usuário ativo, em ordem de nome e, no nome repetido, de id. `desde` é o `decidido_em` desse vínculo; a coluna aceita
   * nulo, e então vale a criação dele.
   */
  alunos(turmaId: string): Promise<AlunoDaTurma[]> {
    return this.banco
      .select({ alunoId: usuario.id, nome: usuario.nome, desde: sql<Date>`coalesce(${vinculo.decididoEm}, ${vinculo.criadoEm})`.mapWith(vinculo.criadoEm) })
      .from(vinculo)
      .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
      .where(
        and(
          eq(vinculo.escolaId, requireEscolaId()),
          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
          eq(vinculo.turmaId, turmaId),
          eq(vinculo.papel, 'aluno'),
          eq(vinculo.estado, 'confirmado'),
          isNull(usuario.desativadoEm),
        ),
      )
      .orderBy(asc(usuario.nome), asc(usuario.id))
  }

  /** Todas as aplicações da turma nas disciplinas dadas, abertas e encerradas, as segundas chamadas inclusive, da mais antiga para a mais nova. */
  aplicacoes(turmaId: string, disciplinas: readonly string[]): Promise<AplicacaoDaTurma[]> {
    const original = alias(artefato, 'original')
    return this.banco
      .select({
        id: atividadeAplicada.id,
        atividadeId: original.id,
        titulo: original.titulo,
        estado: atividadeAplicada.estado,
        aplicadaEm: atividadeAplicada.aplicadaEm,
        encerradaEm: atividadeAplicada.encerradaEm,
        segundaChamadaDe: atividadeAplicada.segundaChamadaDe,
      })
      .from(atividadeAplicada)
      .innerJoin(artefato, artefatoDaAplicacao)
      .innerJoin(original, and(eq(original.escolaId, artefato.escolaId), eq(original.anoLetivoId, artefato.anoLetivoId), eq(original.id, idDaAtividade)))
      .where(
        and(
          eq(atividadeAplicada.escolaId, requireEscolaId()),
          eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
          eq(atividadeAplicada.turmaId, turmaId),
          inArray(artefato.disciplinaId, [...disciplinas]),
        ),
      )
      .orderBy(asc(atividadeAplicada.aplicadaEm), asc(atividadeAplicada.id))
  }

  /**
   * O acerto de cada aluno em cada habilidade e atividade, nos lotes **aprovados** da turma nas disciplinas dadas, na ordem do código: o pendente, o rejeitado e o substituído não entram, e o
   * aprovado anterior vale até a aprovação do recorrigido.
   */
  acertos(turmaId: string, disciplinas: readonly string[]): Promise<AcertoNaAtividade[]> {
    const habilidade = sql`jsonb_to_recordset(${correcao.porHabilidade}) as habilidade(codigo text, acertos int, total int)`
    return this.banco
      .select({ alunoId: correcao.alunoId, codigo: sql<string | null>`habilidade.codigo`, atividadeId: idDaAtividade, acertos: sql<number>`sum(habilidade.acertos)::int`, total: sql<number>`sum(habilidade.total)::int` })
      .from(entrega)
      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, entrega.escolaId), eq(atividadeAplicada.anoLetivoId, entrega.anoLetivoId), eq(atividadeAplicada.id, entrega.atividadeAplicadaId)))
      .innerJoin(artefato, artefatoDaAplicacao)
      .innerJoin(correcao, and(eq(correcao.escolaId, entrega.escolaId), eq(correcao.anoLetivoId, entrega.anoLetivoId), eq(correcao.entregaId, entrega.id)))
      .crossJoinLateral(habilidade)
      .where(
        and(
          eq(entrega.escolaId, requireEscolaId()),
          eq(entrega.anoLetivoId, requireAnoEmCurso()),
          eq(entrega.turmaId, turmaId),
          eq(entrega.estado, 'aprovada'),
          inArray(artefato.disciplinaId, [...disciplinas]),
        ),
      )
      .groupBy(correcao.alunoId, sql`habilidade.codigo`, idDaAtividade)
      .orderBy(sql`habilidade.codigo`)
  }

  /** As tentativas das aplicações dadas (as que `aplicacoes` devolveu: a turma e as disciplinas vêm delas), com o `now()` do banco na mesma leitura. Sem aplicação nenhuma, não há consulta. */
  tentativas(atividadeAplicadaIds: readonly string[]): Promise<TentativaDaTurma[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({
        alunoId: tentativaAtividade.alunoId,
        atividadeAplicadaId: tentativaAtividade.atividadeAplicadaId,
        enviadaEm: tentativaAtividade.enviadaEm,
        envio: tentativaAtividade.envio,
        iniciadaEm: tentativaAtividade.iniciadaEm,
        limiteBaseEm: tentativaAtividade.limiteBaseEm,
        agora: sql`now()`.mapWith(tentativaAtividade.iniciadaEm),
      })
      .from(tentativaAtividade)
      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds])))
  }

  /** As extensões de tempo das aplicações dadas (as que `aplicacoes` devolveu), as de cada aluno e as da turma: `limiteDaTentativa` escolhe as que valem para cada um. */
  extensoes(atividadeAplicadaIds: readonly string[]): Promise<ExtensaoDaAplicacao[]> {
    return this.banco
      .select({ atividadeAplicadaId: extensaoDeTempo.atividadeAplicadaId, alunoId: extensaoDeTempo.alunoId, minutos: extensaoDeTempo.minutos })
      .from(extensaoDeTempo)
      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
  }
}
