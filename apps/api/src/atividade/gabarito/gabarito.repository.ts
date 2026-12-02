import {
  artefato,
  atividadeAplicada,
  contestacaoDeQuestao,
  gabaritoCorrigido,
  idDoLoteDaTela,
  loteCandidato,
  loteDaTela,
  requireAnoEmCurso,
  requireEscolaId,
  requestSessao,
  turma,
  usuario,
  type AplicacaoTravada,
  type Database,
  type DatabaseTransaction,
} from '@educa/core'
import { InvariantException, type EstadoDeAtividadeAplicada, type EstadoDeEntrega } from '@educa/shared'
import { and, asc, eq, inArray, or, sql, type SQL } from 'drizzle-orm'
import { comVinculoConfirmadoDoProfessor, disciplinaDoArtefato } from '../../assistente/turma-do-professor.repository.js'

/** A aplicação do `:id`, no alcance da professora: o artefato **original** dela (o da versão adaptada é o `origem_id`) e se já tem lote. */
export interface AplicacaoDaCorrecao {
  readonly id: string
  readonly originalId: string
  readonly temLote: boolean
}

/** Uma aplicação do artefato (original ou adaptada), em qualquer turma da escola, com o estado lido **antes** da trava. */
export interface AplicacaoDoArtefato {
  readonly id: string
  readonly estado: EstadoDeAtividadeAplicada
}

export interface CorrecaoRegistrada {
  readonly questao: number
  readonly anterior: number
  readonly alternativa: number
  readonly corrigidoEm: Date
  /** Nulo se quem corrigiu foi eliminado: o registro fica, sem nome. */
  readonly nome: string | null
}

/** Uma aplicação do artefato como a tela a lista: a turma e o estado do lote, e se a professora do contexto tem vínculo nela. */
export interface AplicacaoNaTela {
  readonly atividadeAplicadaId: string
  readonly turmaId: string
  readonly turmaNome: string
  readonly estadoDoLote: EstadoDeEntrega | null
  readonly vinculada: boolean
}

export interface NovaCorrecaoDoGabarito {
  readonly artefatoId: string
  readonly questao: number
  readonly alternativa: number
  readonly anterior: number
}

/**
 * A correção do gabarito (correcao-e-atencao, 6.0; Tech Spec, seções 4, 5.1 e 6). **Escola e ano são os do contexto, em toda consulta** (regra 10, item 3). **O alcance da professora** (vínculo confirmado
 * na turma e na disciplina da aplicação) é conferido só em `aplicacaoNoAlcance`, pelo `:id`; o resto parte do artefato original que ela devolveu e alcança, de propósito, **as aplicações das outras
 * turmas da escola** (PRD, seção 6): delas, a tela recebe a turma e o estado do lote, e das contestações só a contagem.
 *
 * Nada daqui guarda nota, conceito nem texto sobre o aluno (D46, D55, D57).
 */
export class CorrecaoDoGabaritoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  async aplicacaoNoAlcance(atividadeAplicadaId: string): Promise<AplicacaoDaCorrecao | undefined> {
    const [linha] = await this.banco
      .select({ id: atividadeAplicada.id, originalId: sql<string>`coalesce(${artefato.origemId}, ${artefato.id})`, loteId: idDoLoteDaTela(atividadeAplicada) })
      .from(atividadeAplicada)
      .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
      .where(
        and(
          eq(atividadeAplicada.escolaId, requireEscolaId()),
          eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
          eq(atividadeAplicada.id, atividadeAplicadaId),
          comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
        ),
      )
    return linha === undefined ? undefined : { id: linha.id, originalId: linha.originalId, temLote: linha.loteId !== null }
  }

  #artefato(artefatoId: string) {
    return this.banco
      .select({ conteudo: artefato.conteudo })
      .from(artefato)
      .where(and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.id, artefatoId)))
  }

  async conteudoDoArtefato(artefatoId: string): Promise<unknown> {
    const [linha] = await this.#artefato(artefatoId)
    return linha?.conteudo
  }

  /**
   * O artefato original **travado até o fim da transação** (`for update`): a segunda correção da mesma atividade espera e relê o efetivo, e a aplicação nova do próprio original (o aplicar trava o artefato
   * que aplica) espera a correção. É a primeira trava da ordem: artefato, aplicações por id, lote pendente, lote aprovado (`cenarios.md` §3).
   */
  async lockArtefato(artefatoId: string): Promise<unknown> {
    const [linha] = await this.#artefato(artefatoId).for('update')
    return linha?.conteudo
  }

  /** As correções do gabarito do artefato original, da mais antiga para a mais nova (o id é `uuidv7`): a última da questão é a que vale. */
  async correcoes(artefatoId: string): Promise<CorrecaoRegistrada[]> {
    return this.banco
      .select({ questao: gabaritoCorrigido.questao, anterior: gabaritoCorrigido.anterior, alternativa: gabaritoCorrigido.alternativa, corrigidoEm: gabaritoCorrigido.corrigidoEm, nome: usuario.nome })
      .from(gabaritoCorrigido)
      .leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
      .where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, artefatoId)))
      .orderBy(asc(gabaritoCorrigido.id))
  }

  /** O original e as versões adaptadas dele, na escola e no ano: o `from` é o artefato, e as aplicações vêm pela junção. */
  #doOriginal(originalId: string): SQL | undefined {
    return and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), or(eq(artefato.id, originalId), eq(artefato.origemId, originalId)))
  }

  #aplicacaoDoArtefato() {
    return and(eq(atividadeAplicada.escolaId, artefato.escolaId), eq(atividadeAplicada.anoLetivoId, artefato.anoLetivoId), eq(atividadeAplicada.artefatoId, artefato.id))
  }

  /** A consulta das aplicações do artefato, à parte para o `EXPLAIN` do teste de integração medir a que roda. **Em ordem de id**, que é a ordem em que a correção as trava. */
  consultaDasAplicacoes(originalId: string) {
    return this.banco
      .select({ id: atividadeAplicada.id, estado: atividadeAplicada.estado })
      .from(artefato)
      .innerJoin(atividadeAplicada, this.#aplicacaoDoArtefato())
      .where(this.#doOriginal(originalId))
      .orderBy(asc(atividadeAplicada.id))
  }

  /** Não é outra consulta: é a execução de `consultaDasAplicacoes`. */
  async aplicacoesDoArtefato(originalId: string): Promise<AplicacaoDoArtefato[]> {
    return this.consultaDasAplicacoes(originalId)
  }

  /**
   * A aplicação **travada até o fim da transação**, com o que o `corrigirLote` pede. `update` para a encerrada, que vai ser recorrigida; `share` para a aberta, que convive com o começar da prova e com a
   * resposta (que a tomam em `for share`) e só ordena com o encerrar. O estado que volta é o **relido depois da trava**.
   */
  async lock(atividadeAplicadaId: string, forca: 'update' | 'share'): Promise<AplicacaoTravada> {
    const [linha] = await this.banco
      .select({ id: atividadeAplicada.id, turmaId: atividadeAplicada.turmaId, estado: atividadeAplicada.estado, disciplinaId: artefato.disciplinaId, conteudo: artefato.conteudo, modo: atividadeAplicada.modo })
      .from(atividadeAplicada)
      .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
      .where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)))
      .for(forca, { of: atividadeAplicada })
    // O id vem de `aplicacoesDoArtefato`, na mesma transação, e a aplicação do ano em curso não é apagada.
    if (linha === undefined) throw new InvariantException('aplicação do artefato não encontrada para travar')
    return linha
  }

  /** Grava a correção, com a pessoa da sessão como autora, e devolve o id (é o que a contestação aceita aponta). */
  async save(nova: NovaCorrecaoDoGabarito): Promise<string> {
    const [linha] = await this.banco
      .insert(gabaritoCorrigido)
      .values({ ...nova, escolaId: requireEscolaId(), anoLetivoId: requireAnoEmCurso(), corrigidoPor: requestSessao().usuarioId })
      .returning({ id: gabaritoCorrigido.id })
    if (linha === undefined) throw new InvariantException('correção do gabarito não gravada')
    return linha.id
  }

  /**
   * Aceita as contestações **abertas** da questão que marcaram a **alternativa nova**, nas aplicações dadas, e as liga à correção (PRD, RF4). As de outra alternativa seguem abertas, para a recusa, e a já
   * decidida não muda: o `estado = 'aberta'` no próprio `update` é o que segura a recusa que chegue no meio. Devolve os ids aceitos.
   */
  async aceitarAbertas(atividadeAplicadaIds: readonly string[], questao: number, alternativa: number, gabaritoCorrigidoId: string): Promise<string[]> {
    const aceitas = await this.banco
      .update(contestacaoDeQuestao)
      .set({ estado: 'aceita', decididaPor: requestSessao().usuarioId, decididaEm: sql`now()`, gabaritoCorrigidoId })
      .where(
        and(
          eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
          eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
          inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds]),
          eq(contestacaoDeQuestao.questao, questao),
          eq(contestacaoDeQuestao.alternativa, alternativa),
          eq(contestacaoDeQuestao.estado, 'aberta'),
        ),
      )
      .returning({ id: contestacaoDeQuestao.id })
    return aceitas.map((aceita) => aceita.id)
  }

  /** As aplicações do artefato como a tela as lista: de cada uma, só a turma e o estado do lote da tela. */
  async aplicacoesNaTela(originalId: string): Promise<AplicacaoNaTela[]> {
    return this.banco
      .select({
        atividadeAplicadaId: atividadeAplicada.id,
        turmaId: atividadeAplicada.turmaId,
        turmaNome: turma.nome,
        estadoDoLote: loteDaTela<EstadoDeEntrega>(atividadeAplicada, sql`${loteCandidato.estado}`),
        vinculada: sql<boolean>`${comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada))}`,
      })
      .from(artefato)
      .innerJoin(atividadeAplicada, this.#aplicacaoDoArtefato())
      .innerJoin(turma, and(eq(turma.escolaId, atividadeAplicada.escolaId), eq(turma.id, atividadeAplicada.turmaId)))
      .where(this.#doOriginal(originalId))
      .orderBy(asc(atividadeAplicada.id))
  }

  #abertas(atividadeAplicadaIds: readonly string[]): SQL | undefined {
    return and(
      eq(contestacaoDeQuestao.escolaId, requireEscolaId()),
      eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()),
      inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds]),
      eq(contestacaoDeQuestao.estado, 'aberta'),
    )
  }

  /** As abertas das aplicações dadas, em contagem por questão e alternativa marcada: sem aluno. */
  async abertasPorAlternativa(atividadeAplicadaIds: readonly string[]): Promise<{ questao: number; alternativa: number; quantidade: number }[]> {
    return this.banco
      .select({ questao: contestacaoDeQuestao.questao, alternativa: contestacaoDeQuestao.alternativa, quantidade: sql<number>`count(*)::int` })
      .from(contestacaoDeQuestao)
      .where(this.#abertas(atividadeAplicadaIds))
      .groupBy(contestacaoDeQuestao.questao, contestacaoDeQuestao.alternativa)
      .orderBy(asc(contestacaoDeQuestao.questao), asc(contestacaoDeQuestao.alternativa))
  }

  /** As abertas das aplicações dadas **só** em contagem por turma: é o que a professora lê das turmas sem vínculo dela. */
  async abertasPorTurma(atividadeAplicadaIds: readonly string[]): Promise<{ turmaId: string; abertas: number }[]> {
    return this.banco
      .select({ turmaId: atividadeAplicada.turmaId, abertas: sql<number>`count(*)::int` })
      .from(contestacaoDeQuestao)
      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
      .where(this.#abertas(atividadeAplicadaIds))
      .groupBy(atividadeAplicada.turmaId)
      .orderBy(asc(atividadeAplicada.turmaId))
  }
}
