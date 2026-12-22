import { DomainException, execucaoAgente, FUSO_DO_USO, requireAnoEmCurso, requireEscolaId, mensagemAgente, requestSessao, threadAgente, type Database, type DatabaseTransaction } from '@educa/core'
import { ErrorCode, InvariantException, type AutorDeMensagemDeAgente, type ConteudoDaMensagemDoAgente } from '@educa/shared'
import { and, desc, eq, isNull, lt, sql } from 'drizzle-orm'

const AGENTE = 'assistente_de_ensino'

/** Uma linha de `mensagem_agente`, como o service a recebe: o `conteudo` ainda não foi validado. */
export interface MensagemGravada {
  readonly id: string
  readonly autor: AutorDeMensagemDeAgente
  readonly conteudo: unknown
  readonly turmaId: string | null
  readonly disciplinaId: string | null
  readonly criadaEm: Date
}

/** A pergunta que disparou uma execução: o texto, e a turma e a disciplina que o professor escolheu ao escrever. */
export interface PerguntaDaExecucao {
  readonly id: string
  readonly threadId: string
  readonly conteudo: unknown
  readonly turmaId: string
  readonly disciplinaId: string
}

/** Uma conversa do professor do contexto, como o envio que a indica a confere. */
export interface ConversaPropria {
  readonly anoLetivoId: string
  /** A última mensagem é de um dia anterior, no calendário de São Paulo. */
  readonly reaberta: boolean
}

/**
 * A conversa do professor com o Assistente de ensino (MVP, A2): as threads dele e as mensagens delas.
 *
 * Ele tem várias (F7, 2.0). **A conversa em uso** é a thread mais recente não apagada dele no ano em curso
 * (`atualizada_em desc, id desc`): é a que `GET /v1/assistente/conversa` mostra.
 *
 * **Só o dono lê** (regra 70, item 8). Escola e dono vêm da sessão (regra 10, item 3), e o id de conversa que chega de
 * fora só vale com o `usuario_id` do contexto: a conversa de outra pessoa, mesmo da mesma escola, não é achada por id
 * nenhum. Não existe método que leia a conversa de outro usuário, nem para a coordenação.
 *
 * O texto das mensagens nunca sai daqui para log, auditoria, execução ou consumo (regra 20, item 9).
 */
export class ConversaRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  #pessoa() {
    return { escolaId: requireEscolaId(), usuarioId: requestSessao().usuarioId }
  }

  #dono() {
    return { ...this.#pessoa(), anoLetivoId: requireAnoEmCurso() }
  }

  /** A consulta da conversa em uso: a thread mais recente não apagada do professor do contexto com o Assistente, neste ano. */
  #emUso() {
    const { escolaId, anoLetivoId, usuarioId } = this.#dono()
    return this.banco
      .select({ id: threadAgente.id })
      .from(threadAgente)
      .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm)))
      .orderBy(desc(threadAgente.atualizadaEm), desc(threadAgente.id))
      .limit(1)
  }

  /** O id da conversa em uso, se há uma. */
  async conversaEmUso(): Promise<string | undefined> {
    const [linha] = await this.#emUso()
    return linha?.id
  }

  /**
   * A conversa deste id, **de qualquer ano**, se é do professor do contexto com o Assistente e não foi apagada: quem chama
   * confere o ano depois, para a conversa alheia de outro ano responder como a que não existe. Com `travando`, a linha fica
   * presa (`for update`) até o fim da transação.
   */
  async propria(conversaId: string, { travando = false }: { travando?: boolean } = {}): Promise<ConversaPropria | undefined> {
    const { escolaId, usuarioId } = this.#pessoa()
    const consulta = this.banco
      .select({ anoLetivoId: threadAgente.anoLetivoId, reaberta: sql<boolean>`(${threadAgente.atualizadaEm} at time zone ${FUSO_DO_USO})::date < (now() at time zone ${FUSO_DO_USO})::date` })
      .from(threadAgente)
      .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
    const [linha] = await (travando ? consulta.for('update') : consulta)
    return linha
  }

  /** Uma conversa nova do professor do contexto, no ano em curso. Roda na transação que grava a execução e a primeira pergunta. */
  async create(titulo: string): Promise<string> {
    const [nova] = await this.banco
      .insert(threadAgente)
      .values({ ...this.#dono(), agente: AGENTE, titulo })
      .returning({ id: threadAgente.id })
    if (nova === undefined) throw new InvariantException('thread do Assistente não criada')
    return nova.id
  }

  /** Gravar em conversa que não é do professor do contexto, neste ano, é `NAO_ENCONTRADO`: o id pode ter vindo do cliente. */
  async #exigirDono(threadId: string): Promise<void> {
    const { escolaId, anoLetivoId, usuarioId } = this.#dono()
    const [linha] = await this.banco
      .select({ id: threadAgente.id })
      .from(threadAgente)
      .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), eq(threadAgente.id, threadId)))
    if (linha === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
  }

  /** A mensagem do professor, ligada à execução que ela disparou. Roda na transação que grava a execução. */
  async saveDoUsuario(threadId: string, execucaoId: string, mensagem: { texto: string; turmaId: string; disciplinaId: string }): Promise<void> {
    await this.#exigirDono(threadId)
    const { escolaId, anoLetivoId } = this.#dono()
    await this.banco.insert(mensagemAgente).values({
      escolaId,
      anoLetivoId,
      threadId,
      execucaoId,
      autor: 'usuario',
      conteudo: { tipo: 'texto', texto: mensagem.texto },
      turmaId: mensagem.turmaId,
      disciplinaId: mensagem.disciplinaId,
    })
    await this.#marcarAtualizada(threadId)
  }

  /** A resposta do Assistente, ligada à execução que a produziu. Roda na transação que conclui a execução. */
  async saveDoAgente(threadId: string, execucaoId: string, conteudo: ConteudoDaMensagemDoAgente): Promise<string> {
    await this.#exigirDono(threadId)
    const { escolaId, anoLetivoId } = this.#dono()
    const [gravada] = await this.banco.insert(mensagemAgente).values({ escolaId, anoLetivoId, threadId, execucaoId, autor: 'agente', conteudo }).returning({ id: mensagemAgente.id })
    if (gravada === undefined) throw new InvariantException('mensagem do Assistente não gravada')
    await this.#marcarAtualizada(threadId)
    return gravada.id
  }

  /**
   * `atualizada_em` é a data da última mensagem, gravada só em conversa não apagada do próprio professor com o Assistente.
   * `now()` é o início da transação, o mesmo da mensagem, e o `greatest` não deixa a data voltar quando a transação mais
   * antiga esperou a trava de outra.
   */
  async #marcarAtualizada(threadId: string): Promise<void> {
    const { escolaId, anoLetivoId, usuarioId } = this.#dono()
    await this.banco
      .update(threadAgente)
      .set({ atualizadaEm: sql`greatest(${threadAgente.atualizadaEm}, now())` })
      .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, threadId)))
  }

  /**
   * A pergunta da execução desta chave de envio, **se foi o professor do contexto que a pediu** e a mensagem está na
   * thread dele. É o que a execução relê antes de rodar: o texto que vale é o gravado, e não o do corpo de um reenvio.
   */
  async perguntaDaChave(chaveEnvio: string): Promise<PerguntaDaExecucao | undefined> {
    const { escolaId, anoLetivoId, usuarioId } = this.#dono()
    const [linha] = await this.banco
      .select({ id: mensagemAgente.id, threadId: mensagemAgente.threadId, conteudo: mensagemAgente.conteudo, turmaId: mensagemAgente.turmaId, disciplinaId: mensagemAgente.disciplinaId })
      .from(execucaoAgente)
      .innerJoin(mensagemAgente, and(eq(mensagemAgente.escolaId, execucaoAgente.escolaId), eq(mensagemAgente.anoLetivoId, execucaoAgente.anoLetivoId), eq(mensagemAgente.execucaoId, execucaoAgente.id), eq(mensagemAgente.autor, 'usuario')))
      .innerJoin(threadAgente, and(eq(threadAgente.escolaId, mensagemAgente.escolaId), eq(threadAgente.anoLetivoId, mensagemAgente.anoLetivoId), eq(threadAgente.id, mensagemAgente.threadId)))
      .where(
        and(
          eq(execucaoAgente.escolaId, escolaId),
          eq(execucaoAgente.anoLetivoId, anoLetivoId),
          eq(execucaoAgente.chaveEnvio, chaveEnvio),
          eq(execucaoAgente.solicitadaPor, usuarioId),
          eq(threadAgente.usuarioId, usuarioId),
          eq(threadAgente.agente, AGENTE),
        ),
      )
    if (linha === undefined || linha.turmaId === null || linha.disciplinaId === null) return undefined
    return { id: linha.id, threadId: linha.threadId, conteudo: linha.conteudo, turmaId: linha.turmaId, disciplinaId: linha.disciplinaId }
  }

  /**
   * As mensagens desta conversa anteriores a `antes` (ou as mais recentes, sem ele), **da mais nova para a mais antiga**,
   * até `limite`. A conversa precisa ser do professor do contexto, deste ano e não apagada; senão, a lista é vazia. O id é
   * `uuidv7`, na ordem do tempo, e o índice `(escola_id, thread_id, id)` serve a página (regra 80, item 8).
   */
  async anteriores(conversaId: string, antes: string | undefined, limite: number): Promise<MensagemGravada[]> {
    const { escolaId, anoLetivoId, usuarioId } = this.#dono()
    const daPessoa = this.banco
      .select({ id: threadAgente.id })
      .from(threadAgente)
      .where(and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.anoLetivoId, anoLetivoId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm), eq(threadAgente.id, conversaId)))
    return this.banco
      .select({ id: mensagemAgente.id, autor: mensagemAgente.autor, conteudo: mensagemAgente.conteudo, turmaId: mensagemAgente.turmaId, disciplinaId: mensagemAgente.disciplinaId, criadaEm: mensagemAgente.criadaEm })
      .from(mensagemAgente)
      .where(
        and(
          eq(mensagemAgente.escolaId, escolaId),
          eq(mensagemAgente.anoLetivoId, anoLetivoId),
          eq(mensagemAgente.threadId, daPessoa),
          antes === undefined ? undefined : lt(mensagemAgente.id, antes),
        ),
      )
      .orderBy(desc(mensagemAgente.id))
      .limit(limite)
  }
}
