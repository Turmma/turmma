import { artefato, atividadeAplicada, contestacaoDeQuestao, correcao, entrega, extensaoDeTempo, requireAnoEmCurso, requireEscolaId, tentativaAtividade, usuario, vinculo, type AcertoNaAtividade, type AplicacaoDaAtividade, type Database, type DatabaseTransaction, type TentativaDoEnvio } from '@educa/core'
import { MAXIMO_DE_CONTESTACOES_NA_FICHA, type EstadoDeContestacao, type EstadoDeEntrega, type EstadoDeVinculo, type ExtensaoDoLimite } from '@educa/shared'
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'

/** Um aluno que está na turma agora, com o instante em que o vínculo atual dele começou. */
export interface AlunoDaTurma {
  readonly alunoId: string
  readonly nome: string
  readonly desde: Date
}

/** Um vínculo de aluno de uma pessoa na turma, no que a ficha pergunta: se ela ainda está nela, e desde quando. */
export interface VinculoDoAlunoNaTurma extends AlunoDaTurma {
  readonly estado: EstadoDeVinculo
  readonly desativadoEm: Date | null
}

/** O estado de um lote em que o aluno tem correção, com a aplicação dele. */
export interface LoteDoAluno {
  readonly atividadeAplicadaId: string
  readonly estado: EstadoDeEntrega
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

/**
 * Uma contestação do aluno, com o que a `situacao` dela pede: o gabarito do artefato da aplicação e o gravado no lote aprovado em que ele está (`null` no lote que não o gravou). **Sem a justificativa da recusa e sem quem decidiu** (docs/lgpd.md, a contestação de questão).
 */
export interface ContestacaoDoAlunoNaAplicacao {
  readonly atividadeAplicadaId: string
  readonly questao: number
  readonly alternativa: number
  readonly estado: EstadoDeContestacao
  readonly criadaEm: Date
  readonly decididaEm: Date | null
  readonly gabaritoDoArtefato: number[]
  readonly gabaritoDoLote: number[] | null
}

/** Uma extensão de tempo de uma aplicação: de um aluno, ou da turma inteira (`alunoId` nulo). */
export interface ExtensaoDaAplicacao extends ExtensaoDoLimite {
  readonly atividadeAplicadaId: string
}

const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))
/** A atividade é o artefato original: o da versão adaptada aponta para ele em `origem_id`. */
const idDaAtividade = sql<string>`coalesce(${artefato.origemId}, ${artefato.id})`
/** O começo do vínculo: o `decidido_em`; a coluna aceita nulo, e então vale a criação dele. */
const inicioDoVinculo = sql<Date>`coalesce(${vinculo.decididoEm}, ${vinculo.criadoEm})`.mapWith(vinculo.criadoEm)
const usuarioDoVinculo = and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId))

/**
 * Os fatos de "Atenção na turma" (atencao-na-turma, 3.0, 5.0 e 6.0; Tech Spec, seção 5, passo 1; D88), na escola e no ano letivo do contexto: quem está na turma, o vínculo de um aluno nela, o que foi aplicado a ela, o acerto
 * dos lotes **aprovados**, as tentativas, as extensões de tempo, o estado dos lotes de um aluno e as contestações dele. Quem pode ler é decidido antes, por `disciplinasDaProfessora`; as leituras daqui recebem as disciplinas, ou os ids das aplicações que `aplicacoes` devolveu, e não conferem quem pede.
 * Nenhuma lê o Tutor nem a saída da aba (D88; regra 70, item 7).
 */
export class AtencaoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /** Os alunos da turma agora: vínculo de aluno `confirmado`, de usuário ativo, em ordem de nome e, no nome repetido, de id. `desde` é o começo desse vínculo (`inicioDoVinculo`). */
  alunos(turmaId: string): Promise<AlunoDaTurma[]> {
    return this.banco
      .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo })
      .from(vinculo)
      .innerJoin(usuario, usuarioDoVinculo)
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

  /**
   * O fato (d) da ficha (Tech Spec, seção 5, passo 5): os vínculos de **aluno** desta pessoa nesta turma, só o `confirmado` e o `encerrado`, o do usuário desativado inclusive. Lista vazia é quem nunca foi aluno dela
   * no ano em curso (o pendente e o contestado não contam). Saem do mais antigo para o mais novo. Quem decide o que cada um mostra é o service.
   */
  vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
    return this.banco
      .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
      .from(vinculo)
      .innerJoin(usuario, usuarioDoVinculo)
      .where(
        and(
          eq(vinculo.escolaId, requireEscolaId()),
          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
          eq(vinculo.turmaId, turmaId),
          eq(vinculo.usuarioId, alunoId),
          eq(vinculo.papel, 'aluno'),
          inArray(vinculo.estado, ['confirmado', 'encerrado']),
        ),
      )
      .orderBy(asc(vinculo.criadoEm), asc(vinculo.id))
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
   * aprovado anterior vale até a aprovação do recorrigido. Com `alunoId`, só o dele (a ficha).
   */
  acertos(turmaId: string, disciplinas: readonly string[], alunoId?: string): Promise<AcertoNaAtividade[]> {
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
          alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId),
        ),
      )
      .groupBy(correcao.alunoId, sql`habilidade.codigo`, idDaAtividade)
      .orderBy(sql`habilidade.codigo`)
  }

  /** As tentativas das aplicações dadas (as que `aplicacoes` devolveu: a turma e as disciplinas vêm delas), com o `now()` do banco na mesma leitura. Com `alunoId`, só as dele (a ficha). Sem aplicação nenhuma, não há consulta. */
  tentativas(atividadeAplicadaIds: readonly string[], alunoId?: string): Promise<TentativaDaTurma[]> {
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
      .where(
        and(
          eq(tentativaAtividade.escolaId, requireEscolaId()),
          eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()),
          inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds]),
          alunoId === undefined ? undefined : eq(tentativaAtividade.alunoId, alunoId),
        ),
      )
  }

  /** O resto do fato (c), só para a `correcao` das entregas da ficha: o estado de cada lote em que o aluno tem correção, nas aplicações dadas (as que `aplicacoes` devolveu). Sem aplicação nenhuma, não há consulta. */
  lotesDoAluno(atividadeAplicadaIds: readonly string[], alunoId: string): Promise<LoteDoAluno[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({ atividadeAplicadaId: correcao.atividadeAplicadaId, estado: entrega.estado })
      .from(correcao)
      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId)))
      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
  }

  /**
   * O fato (e), só da ficha: as contestações do aluno nas aplicações dadas (as que `aplicacoes` devolveu), cada uma com o gabarito do lote **aprovado** em que ele está nela. Saem as abertas primeiro (sem data de decisão) e depois as decididas, da decisão mais
   * recente para a mais antiga; no empate, a criada por último, e então o id. Lê no máximo uma a mais que o teto da ficha, para quem chama saber que cortou. Sem aplicação nenhuma, não há consulta.
   */
  contestacoes(atividadeAplicadaIds: readonly string[], alunoId: string): Promise<ContestacaoDoAlunoNaAplicacao[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({
        atividadeAplicadaId: contestacaoDeQuestao.atividadeAplicadaId,
        questao: contestacaoDeQuestao.questao,
        alternativa: contestacaoDeQuestao.alternativa,
        estado: contestacaoDeQuestao.estado,
        criadaEm: contestacaoDeQuestao.criadaEm,
        decididaEm: contestacaoDeQuestao.decididaEm,
        gabaritoDoArtefato: sql<number[]>`jsonb_path_query_array(${artefato.conteudo}, '$.questoes[*].gabarito')`,
        gabaritoDoLote: entrega.gabarito,
      })
      .from(contestacaoDeQuestao)
      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
      .innerJoin(artefato, artefatoDaAplicacao)
      .innerJoin(
        correcao,
        and(eq(correcao.escolaId, contestacaoDeQuestao.escolaId), eq(correcao.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(correcao.atividadeAplicadaId, contestacaoDeQuestao.atividadeAplicadaId), eq(correcao.alunoId, contestacaoDeQuestao.alunoId)),
      )
      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId), eq(entrega.estado, 'aprovada')))
      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
      .limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)
  }

  /** As extensões de tempo das aplicações dadas (as que `aplicacoes` devolveu), as de cada aluno e as da turma: `limiteDaTentativa` escolhe as que valem para cada um. Sem aplicação nenhuma, não há consulta. */
  extensoes(atividadeAplicadaIds: readonly string[]): Promise<ExtensaoDaAplicacao[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({ atividadeAplicadaId: extensaoDeTempo.atividadeAplicadaId, alunoId: extensaoDeTempo.alunoId, minutos: extensaoDeTempo.minutos })
      .from(extensaoDeTempo)
      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
  }
}
