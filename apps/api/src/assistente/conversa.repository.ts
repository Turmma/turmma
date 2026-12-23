import { anoLetivo, DomainException, execucaoAgente, FUSO_DO_USO, requireAnoEmCurso, requireEscolaId, mensagemAgente, requestSessao, threadAgente, type Database, type DatabaseTransaction } from '@educa/core'
import { ErrorCode, InvariantException, type AutorDeMensagemDeAgente, type ConteudoDaMensagemDoAgente } from '@educa/shared'
import { and, desc, eq, isNull, lt, sql } from 'drizzle-orm'
import type { PosicaoNaLista } from './cursor-da-lista.js'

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

/** Uma conversa do professor do contexto, como a lista e a leitura a mostram. */
export interface ConversaResumida {
  readonly id: string
  readonly titulo: string
  readonly atualizadaEm: Date
  /** A mesma data em texto, em UTC e com os microssegundos, que o `Date` perde: é a do cursor. */
  readonly posicao: string
  readonly anoLetivoId: string
  readonly ano: number
}

/**
 * A conversa do professor com o Assistente de ensino (MVP, A2): as threads dele e as mensagens delas.
 *
 * Ele tem várias (F7, 2.0). **A conversa em uso** é a thread mais recente não apagada dele no ano em curso
 * (`atualizada_em desc, id desc`): é a que `GET /v1/assistente/conversa` mostra. A lista, a leitura por id, renomear e apagar
 * alcançam as de **qualquer ano**, também sem ano em curso (F7; RF4): filtram por escola e dono, e não pelo ano.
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

  /** As conversas não apagadas do professor do contexto com o Assistente, de qualquer ano. */
  #daDona() {
    const { escolaId, usuarioId } = this.#pessoa()
    return and(eq(threadAgente.escolaId, escolaId), eq(threadAgente.usuarioId, usuarioId), eq(threadAgente.agente, AGENTE), isNull(threadAgente.apagadaEm))
  }

  #resumos() {
    return this.banco
      .select({
        id: threadAgente.id,
        titulo: threadAgente.titulo,
        atualizadaEm: threadAgente.atualizadaEm,
        posicao: sql<string>`to_char(${threadAgente.atualizadaEm} at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')`,
        anoLetivoId: threadAgente.anoLetivoId,
        ano: anoLetivo.ano,
      })
      .from(threadAgente)
      .innerJoin(anoLetivo, and(eq(anoLetivo.escolaId, threadAgente.escolaId), eq(anoLetivo.id, threadAgente.anoLetivoId)))
  }

  /**
   * A consulta de uma página da lista, da última mensagem mais nova para a mais antiga (o id desempata), a partir do que vem
   * depois de `depoisDe`. Servida por `thread_agente_lista_idx` (regra 80, item 8); o teste lê o plano dela.
   */
  consultaDaLista(depoisDe: PosicaoNaLista | undefined, limite: number) {
    return this.#resumos()
      .where(and(this.#daDona(), depoisDe === undefined ? undefined : sql`(${threadAgente.atualizadaEm}, ${threadAgente.id}) < (${depoisDe.atualizadaEm}::timestamptz, ${depoisDe.id}::uuid)`))
      .orderBy(desc(threadAgente.atualizadaEm), desc(threadAgente.id))
      .limit(limite)
  }

  async lista(depoisDe: PosicaoNaLista | undefined, limite: number): Promise<ConversaResumida[]> {
    return this.consultaDaLista(depoisDe, limite)
  }

  /** A conversa deste id, de qualquer ano, se é do professor do contexto com o Assistente e não foi apagada. */
  async resumo(conversaId: string): Promise<ConversaResumida | undefined> {
    const [linha] = await this.#resumos().where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
    return linha
  }

  /** A consulta da conversa em uso: a thread mais recente não apagada do professor do contexto com o Assistente, neste ano. */
  #emUso() {
    return this.banco
      .select({ id: threadAgente.id })
      .from(threadAgente)
      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso())))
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
   * confere o ano depois, para a conversa alheia de outro ano responder como a que não existe. Com `trava`, a linha fica
   * presa até o fim da transação: quem apaga espera. Quem depois grava na própria linha usa `no key update`, e nunca `share`,
   * que daria deadlock entre duas conclusões da mesma conversa.
   */
  async propria(conversaId: string, { trava }: { trava?: 'update' | 'no key update' } = {}): Promise<ConversaPropria | undefined> {
    const consulta = this.banco
      .select({ anoLetivoId: threadAgente.anoLetivoId, reaberta: sql<boolean>`(${threadAgente.atualizadaEm} at time zone ${FUSO_DO_USO})::date < (now() at time zone ${FUSO_DO_USO})::date` })
      .from(threadAgente)
      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
    const [linha] = await (trava === undefined ? consulta : consulta.for(trava))
    return linha
  }

  /**
   * O título novo na conversa deste id, de qualquer ano, se é do professor do contexto e não foi apagada, e diz se gravou.
   * `atualizada_em` não muda: é a data da última mensagem.
   */
  async renomear(conversaId: string, titulo: string): Promise<boolean> {
    const renomeadas = await this.banco
      .update(threadAgente)
      .set({ titulo })
      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
      .returning({ id: threadAgente.id })
    return renomeadas.length > 0
  }

  /**
   * Apaga a conversa deste id (exclusão lógica; o conteúdo sai no expurgo), de qualquer ano, se é do professor do contexto
   * e ainda não foi apagada, e diz se apagou. A já apagada não é achada: a data do primeiro pedido fica.
   */
  async delete(conversaId: string): Promise<boolean> {
    const apagadas = await this.banco
      .update(threadAgente)
      .set({ apagadaEm: sql`now()` })
      .where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
      .returning({ id: threadAgente.id })
    return apagadas.length > 0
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

  /**
   * Gravar em conversa que não é do professor do contexto, neste ano, é `NAO_ENCONTRADO`: o id pode ter vindo do cliente.
   * De propósito **não** confere `apagada_em`, e por isso não usa `#daDona()`: quem recusa a apagada é a releitura travada
   * (`propria`) de quem chama, no envio e na conclusão da resposta.
   */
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

  /** O que entra na conversa pelo lado do Assistente, ligado à execução que o produziu: a resposta, ou a linha do que um cartão gerou. Roda na transação que conclui a execução. */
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
    await this.banco
      .update(threadAgente)
      .set({ atualizadaEm: sql`greatest(${threadAgente.atualizadaEm}, now())` })
      .where(and(this.#daDona(), eq(threadAgente.anoLetivoId, requireAnoEmCurso()), eq(threadAgente.id, threadId)))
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
   * até `limite`. A conversa, **de qualquer ano**, precisa ser do professor do contexto e não apagada; senão, a lista é
   * vazia. O id é `uuidv7`, na ordem do tempo. Com a escola na estatística, o índice `(escola_id, thread_id, id)` serve a
   * página; com a escola fora dela, o planejador pode entrar por `(escola_id, id)` e filtrar a conversa (regra 80, item 8).
   * Com `soFalas`, a linha do artefato gerado fica de fora antes do `limite`: é o que acompanha a mensagem seguinte como turno.
   */
  async anteriores(conversaId: string, antes: string | undefined, limite: number, { soFalas = false }: { soFalas?: boolean } = {}): Promise<MensagemGravada[]> {
    const daPessoa = this.banco.select({ id: threadAgente.id }).from(threadAgente).where(and(this.#daDona(), eq(threadAgente.id, conversaId)))
    return this.banco
      .select({ id: mensagemAgente.id, autor: mensagemAgente.autor, conteudo: mensagemAgente.conteudo, turmaId: mensagemAgente.turmaId, disciplinaId: mensagemAgente.disciplinaId, criadaEm: mensagemAgente.criadaEm })
      .from(mensagemAgente)
      .where(
        and(
          eq(mensagemAgente.escolaId, requireEscolaId()),
          eq(mensagemAgente.threadId, daPessoa),
          antes === undefined ? undefined : lt(mensagemAgente.id, antes),
          soFalas ? sql`${mensagemAgente.conteudo} ->> 'tipo' <> 'artefato_gerado'` : undefined,
        ),
      )
      .orderBy(desc(mensagemAgente.id))
      .limit(limite)
  }
}
