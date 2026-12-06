import { artefato, atividadeAplicada, BnccRepository, entrega, requireAnoEmCurso, requireEscolaId, requestSessao, turma, usuario, vinculo, type Database, type DatabaseTransaction } from '@educa/core'
import { MAXIMO_DE_ALUNOS_NO_DESEMPENHO } from '@educa/shared'
import { and, asc, eq, inArray, isNull, sql, type SQL } from 'drizzle-orm'
import { descricoesDoDiagnostico } from '../../material/habilidades-do-recorte.js'

/** De que disciplinas a leitura é: todas as da turma (coordenação), ou só as que a professora leciona nela. */
export type DisciplinasDaLeitura = 'todas' | readonly string[]

const lotesAprovadosDaTurma = (turmaId: string, disciplinas: DisciplinasDaLeitura): SQL | undefined =>
  and(
    eq(entrega.escolaId, requireEscolaId()),
    eq(entrega.anoLetivoId, requireAnoEmCurso()),
    eq(entrega.turmaId, turmaId),
    eq(entrega.tipo, 'lote_de_correcao'),
    // Só o que a professora validou vale como desempenho: lote pendente ou rejeitado não entra em número nenhum.
    eq(entrega.estado, 'aprovada'),
    disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas]),
  )

const aplicacaoDaEntrega = and(eq(atividadeAplicada.escolaId, entrega.escolaId), eq(atividadeAplicada.anoLetivoId, entrega.anoLetivoId), eq(atividadeAplicada.id, entrega.atividadeAplicadaId))
const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))

/**
 * O desempenho da turma (D34, D45, D46): acerto por habilidade, **só de lote `aprovada`**, na escola e no ano letivo do
 * contexto. Quem pode ler é decidido antes, por `turmaDaEscola` (coordenação) ou `disciplinasDaProfessora`; as leituras
 * de dado recebem as disciplinas e não conferem quem pede. O acerto por aluno e habilidade é lido por `AtencaoRepository.acertosPorAlunoEHabilidade`.
 */
export class DesempenhoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /** A turma do ano em curso da escola do contexto existe? A de outra escola ou de outro ano não é achada. */
  async turmaDaEscola(turmaId: string): Promise<boolean> {
    const [linha] = await this.banco
      .select({ id: turma.id })
      .from(turma)
      .where(and(eq(turma.escolaId, requireEscolaId()), eq(turma.anoLetivoId, requireAnoEmCurso()), eq(turma.id, turmaId)))
    return linha !== undefined
  }

  /**
   * As disciplinas em que a professora **da sessão** tem vínculo `confirmado` na turma, no ano em curso. Lista vazia é
   * a turma que não é dela (ou de outra escola, ou inexistente): quem chama responde `NAO_ENCONTRADO`.
   */
  async disciplinasDaProfessora(turmaId: string): Promise<string[]> {
    const linhas = await this.banco
      .selectDistinct({ disciplinaId: vinculo.disciplinaId })
      .from(vinculo)
      .where(
        and(
          eq(vinculo.escolaId, requireEscolaId()),
          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
          eq(vinculo.turmaId, turmaId),
          eq(vinculo.usuarioId, requestSessao().usuarioId),
          eq(vinculo.papel, 'professor'),
          eq(vinculo.estado, 'confirmado'),
        ),
      )
    return linhas.flatMap((linha) => linha.disciplinaId ?? [])
  }

  /**
   * Quantos lotes aprovados a turma tem, nas disciplinas da leitura. Aqui o lote é o de `tipo = 'lote_de_correcao'`; na soma do acerto (`AtencaoRepository.acertos`), é a entrega com `atividade_aplicada_id`. As duas coincidem pelo check
   * `entrega_alvo_do_tipo`: quem o mudar acerta as duas, ou a contagem, que decide se o acerto é lido, diverge da soma.
   */
  async lotesAprovados(turmaId: string, disciplinas: DisciplinasDaLeitura): Promise<number> {
    const [linha] = await this.banco
      .select({ total: sql<number>`count(*)::int` })
      .from(entrega)
      .innerJoin(atividadeAplicada, aplicacaoDaEntrega)
      .innerJoin(artefato, artefatoDaAplicacao)
      .where(lotesAprovadosDaTurma(turmaId, disciplinas))
    return linha?.total ?? 0
  }

  /** A descrição de cada habilidade que aparece nas atividades dos lotes aprovados, pelo código: a de `habilidade_bncc`, e não a que o conteúdo da questão guarda (`descricoesDoDiagnostico`). */
  async descricoesDasHabilidades(turmaId: string, disciplinas: DisciplinasDaLeitura): Promise<Map<string, string>> {
    const questao = sql`jsonb_array_elements(${artefato.conteudo} -> 'questoes') as questao`
    const linhas = await this.banco
      .selectDistinct({ codigo: sql<string | null>`questao -> 'habilidade' ->> 'codigo'`, descricao: sql<string | null>`questao -> 'habilidade' ->> 'descricao'` })
      .from(entrega)
      .innerJoin(atividadeAplicada, aplicacaoDaEntrega)
      .innerJoin(artefato, artefatoDaAplicacao)
      .crossJoinLateral(questao)
      .where(lotesAprovadosDaTurma(turmaId, disciplinas))
      .orderBy(sql`1`, sql`2`)
    const descricoes = new Map<string, string>()
    // A questão sem habilidade (`habilidade: null` no conteúdo) não tem código nem descrição para guardar.
    for (const linha of linhas) if (linha.codigo !== null && linha.descricao !== null && !descricoes.has(linha.codigo)) descricoes.set(linha.codigo, linha.descricao)
    return descricoesDoDiagnostico(new BnccRepository(this.banco), descricoes)
  }

  /** Os alunos da turma agora: vínculo de aluno `confirmado`, de usuário ativo, em ordem de nome e, no nome repetido, de id. Só id e nome. */
  alunos(turmaId: string): Promise<{ alunoId: string; nome: string }[]> {
    return this.banco
      .selectDistinct({ alunoId: usuario.id, nome: usuario.nome })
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
      .limit(MAXIMO_DE_ALUNOS_NO_DESEMPENHO)
  }
}
