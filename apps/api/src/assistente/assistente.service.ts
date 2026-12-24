import { currentContext, DomainException, METRICS, proporFerramenta, requireEscolaId, ROTULO_ESCOLA, type Database, type Meter } from '@educa/core'
import {
  ErrorCode,
  TAMANHO_MAXIMO_DO_PEDIDO,
  countCaracteresDoPedido,
  conteudoDaMensagemDoAgenteSchema,
  conteudoDaMensagemDoUsuarioSchema,
  conversasDoAssistenteResponseSchema,
  mensagensDaConversaResponseSchema,
  renomearConversaResponseSchema,
  tituloDaConversa,
  type ConversaDoAssistenteQuery,
  type MensagemAoAssistenteRequest,
  type ConversasDoAssistenteQuery,
  type ConversasDoAssistenteResponse,
  type MensagemAceitaResponse,
  type MensagensDaConversaResponse,
  type RenomearConversaRequest,
  type RenomearConversaResponse,
  type ResumoDaConversa,
} from '@educa/shared'
import { ArtefatoRepository } from '../artefato/artefato.repository.js'
import { ExecucaoDaSessaoRepository } from '../ia/execucao.repository.js'
import type { ExecucaoScheduler } from '../ia/execucao.scheduler.js'
import type { TrechoSearch } from '../material/trecho-search.js'
import { exigirDoAnoEmCurso } from './conversa-do-ano.js'
import { ConversaRepository, type ConversaResumida, type MensagemGravada } from './conversa.repository.js'
import { writeCursor, readCursor } from './cursor-da-lista.js'
import type { IaRequestRateLimit } from './ai-request-rate-limit.js'
import { TurmaDoProfessorRepository } from './turma-do-professor.repository.js'

/** A mensagem gravada, com o conteúdo validado de novo na leitura (regra 30, item 7). */
function lida(mensagem: MensagemGravada) {
  const comum = { id: mensagem.id, criadaEm: mensagem.criadaEm.toISOString() }
  if (mensagem.autor === 'usuario') {
    return { ...comum, autor: 'usuario' as const, ...conteudoDaMensagemDoUsuarioSchema.parse(mensagem.conteudo), turmaId: mensagem.turmaId, disciplinaId: mensagem.disciplinaId }
  }
  return { ...comum, autor: 'agente' as const, ...conteudoDaMensagemDoAgenteSchema.parse(mensagem.conteudo) }
}

/** Sem ano em curso, o contexto da sessão traz `null` no lugar do ano: só o texto é um ano. */
const hasAnoEmCurso = (): boolean => typeof currentContext()?.anoLetivoId === 'string'

/**
 * A página como a tela a recebe: o artefato gerado que o professor não alcança hoje (outro ano, vínculo encerrado) vai com
 * `artefatoId` nulo, só com o título (F7; RF2, RF4). Sem ano em curso nada se alcança, e o `ArtefatoRepository`, que o
 * exige, nem é consultado.
 */
async function paraATela(banco: Database, linhas: readonly MensagemGravada[]): Promise<unknown[]> {
  const mensagens = linhas.map(lida)
  const gerados = mensagens.flatMap((mensagem) => (mensagem.tipo === 'artefato_gerado' ? [mensagem.artefatoId] : []))
  const alcancados = gerados.length === 0 || !hasAnoEmCurso() ? new Set<string>() : await new ArtefatoRepository(banco).alcancados(gerados)
  return mensagens.map((mensagem) => (mensagem.tipo === 'artefato_gerado' ? { ...mensagem, artefatoId: alcancados.has(mensagem.artefatoId) ? mensagem.artefatoId : null } : mensagem))
}

function resumoParaATela(conversa: ConversaResumida): ResumoDaConversa {
  return {
    id: conversa.id,
    titulo: conversa.titulo,
    atualizadaEm: conversa.atualizadaEm.toISOString(),
    anoLetivo: { id: conversa.anoLetivoId, ano: conversa.ano },
    somenteLeitura: conversa.anoLetivoId !== currentContext()?.anoLetivoId,
  }
}

/** Uma página das mensagens da conversa, da mais antiga para a mais nova, com o `anterior` quando há mais para trás. */
async function paginaDeMensagens(banco: Database, conversaId: string, antes: string | undefined, limite: number): Promise<{ mensagens: unknown[]; anterior?: string }> {
  const linhas = await new ConversaRepository(banco).anteriores(conversaId, antes?.toLowerCase(), limite + 1)
  const pagina = linhas.slice(0, limite)
  const anterior = linhas.length > limite ? pagina.at(-1)?.id : undefined
  return { mensagens: await paraATela(banco, pagina.reverse()), ...(anterior === undefined ? {} : { anterior }) }
}

/**
 * A conversa do professor com o Assistente de ensino (MVP, A2; D18).
 *
 * - **Só o próprio professor a lê** (regra 70, item 8): escola, ano e dono vêm da sessão, e não há leitura por outra pessoa.
 * - **A lista e a leitura por id valem para qualquer ano**, também sem ano em curso e com a função suspensa; a de outro ano
 *   sai marcada `somenteLeitura` (F7; RF2, RF4).
 * - **Renomear e apagar valem em qualquer ano** e com a função suspensa; a apagada responde como a que não existe em todo
 *   caminho, também à execução que estava no ar (F7; RF3, RF4).
 * - **Sem `conversaId`, o pedido abre uma conversa** com o título tirado do próprio texto, sem modelo; com ele, continua
 *   só a própria, do ano em curso (F7; RF1, RF4).
 * - **A mensagem com mais de 600 caracteres é recusada antes de tudo** (`MENSAGEM_LONGA_DEMAIS`): nem execução, nem
 *   mensagem, nem modelo (F7; RF7).
 * - **O envio grava a mensagem dele, a execução e a conversa nova na mesma transação**, responde `202` e roda depois. A
 *   mesma `chaveEnvio` devolve a mesma execução e a mesma conversa, com uma mensagem e uma resposta (D49).
 * - **O Assistente responde com texto, ou com a proposta de ferramenta**: a pergunta "quer abrir a ferramenta?". A
 *   proposta **não gera nada**: gerar é outro pedido, `POST /v1/ferramentas/:ferramenta/gerar`, depois de o professor
 *   escolher. A turma e a disciplina da proposta são as da mensagem dele, nunca do modelo.
 * - **"Só conversar" é a outra opção da pergunta, com o mesmo peso**: a mensagem com `resposta: 'so_conversar'` é
 *   respondida em texto, sobre o último pedido dele, e nunca com outra proposta. Sem a marca, nada muda.
 * - **Pedido de adaptação vira texto que aponta a ferramenta** (a Adaptação recebe só o tipo, D67), e **pedido de
 *   julgar texto ou resposta de aluno, ou de dar nota, conceito ou pontuação, é recusado por regra fixa da tarefa**,
 *   sem chamar modelo; a resposta que trouxer nota é recusada na conferência da saída, e nada é gravado (D55).
 * - **O texto do professor mora só em `mensagem_agente`**: não vai para `execucao_agente.entrada`, consumo, auditoria
 *   nem log (regra 20, item 9).
 */
export class AssistenteService {
  readonly #reabertas: ReturnType<Meter['createCounter']>
  readonly #longas: ReturnType<Meter['createCounter']>

  constructor(
    private readonly banco: Database,
    private readonly agendador: ExecucaoScheduler,
    private readonly limite: IaRequestRateLimit,
    private readonly trechos: TrechoSearch,
    medidor: Meter,
  ) {
    this.#reabertas = medidor.createCounter(METRICS.assistenteConversaReaberta, { description: 'Envios em conversa do Assistente cuja última mensagem é de outro dia, por escola' })
    this.#longas = medidor.createCounter(METRICS.assistenteMensagemLongaRecusada, { description: 'Mensagens ao Assistente recusadas por passar do tamanho máximo, por escola' })
  }

  /** `GET /v1/assistente/conversas`: uma página das conversas do professor, de qualquer ano, e o cursor da seguinte. */
  async conversas({ cursor, limite }: ConversasDoAssistenteQuery): Promise<ConversasDoAssistenteResponse> {
    const linhas = await new ConversaRepository(this.banco).lista(cursor === undefined ? undefined : readCursor(cursor), limite + 1)
    const pagina = linhas.slice(0, limite)
    const ultima = linhas.length > limite ? pagina.at(-1) : undefined
    const proximo = ultima === undefined ? undefined : writeCursor({ atualizadaEm: ultima.posicao, id: ultima.id })
    return conversasDoAssistenteResponseSchema.parse({ conversas: pagina.map(resumoParaATela), ...(proximo === undefined ? {} : { proximo }) })
  }

  /** `GET /v1/assistente/conversas/:id/mensagens`: a conversa própria, de qualquer ano, e uma página das mensagens dela. */
  async mensagens(conversaId: string, { antes, limite }: ConversaDoAssistenteQuery): Promise<MensagensDaConversaResponse> {
    const conversas = new ConversaRepository(this.banco)
    const conversa = await conversas.resumo(conversaId)
    if (conversa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    return mensagensDaConversaResponseSchema.parse({ conversa: resumoParaATela(conversa), ...(await paginaDeMensagens(this.banco, conversaId, antes, limite)) })
  }

  /** `PATCH /v1/assistente/conversas/:id`: o título que o professor deu, na conversa própria de qualquer ano, e a conversa como ficou. */
  async renomear(conversaId: string, { titulo }: RenomearConversaRequest): Promise<RenomearConversaResponse> {
    const conversas = new ConversaRepository(this.banco)
    if (!(await conversas.renomear(conversaId, titulo))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const conversa = await conversas.resumo(conversaId)
    // Apagada entre a gravação e a leitura: a resposta é a de quem não existe mais.
    if (conversa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    return renomearConversaResponseSchema.parse(resumoParaATela(conversa))
  }

  /**
   * `DELETE /v1/assistente/conversas/:id`: a conversa própria, de qualquer ano, passa a responder como a que não existe.
   * Sem auditoria: ela contaria à coordenação as conversas por professor (regra 70, item 8; D64).
   */
  async delete(conversaId: string): Promise<void> {
    if (!(await new ConversaRepository(this.banco).delete(conversaId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
  }

  /** A conversa em que a pergunta desta chave está gravada, para o reenvio. Sem pergunta, ou com a conversa apagada, `NAO_ENCONTRADO`. */
  async #conversaDaChave(chaveEnvio: string): Promise<string> {
    const conversas = new ConversaRepository(this.banco)
    const pergunta = await conversas.perguntaDaChave(chaveEnvio)
    if (pergunta === undefined || (await conversas.propria(pergunta.threadId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    return pergunta.threadId
  }

  /** Acima de `TAMANHO_MAXIMO_DO_PEDIDO` é `MENSAGEM_LONGA_DEMAIS`, e o contador sobe, com o rótulo só da escola. */
  #exigirNoTamanho(texto: string): void {
    if (countCaracteresDoPedido(texto) <= TAMANHO_MAXIMO_DO_PEDIDO) return
    this.#longas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
    throw new DomainException(ErrorCode.MENSAGEM_LONGA_DEMAIS)
  }

  /** `POST /v1/assistente/mensagens`: grava a pergunta e a execução, na conversa indicada ou numa nova, e responde os dois ids. */
  async send(pedido: MensagemAoAssistenteRequest): Promise<MensagemAceitaResponse> {
    // Antes de tudo (RF7): a mensagem longa não gasta o limite por usuário, não vira execução nem é gravada.
    this.#exigirNoTamanho(pedido.texto)
    await this.limite.count()
    const indicada = pedido.conversaId?.toLowerCase()
    // A conversa antes da turma: sem ano em curso, o pedido que a indica diz por que não continua (Tech Spec §5.1).
    if (indicada !== undefined) await exigirDoAnoEmCurso(new ConversaRepository(this.banco), indicada)
    const turmaId = pedido.turmaId.toLowerCase()
    const disciplinaId = pedido.disciplinaId.toLowerCase()
    // A turma e a disciplina de outra pessoa, de outra escola ou inexistentes respondem igual (regra 10, item 6).
    const daTurma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(turmaId, disciplinaId)
    if (daTurma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    // O reenvio da chave que esta pessoa já teve aceita devolve a mesma execução, mesmo que o material tenha saído do alcance depois do `202`: o pedido existe, e quem decide o que ele vira é a execução.
    const reenvio = (await new ExecucaoDaSessaoRepository(this.banco).daChave(pedido.chaveEnvio))?.tarefa === proporFerramenta.nome
    // Antes do `202`: sem material da série, o chat não responde e nada é gravado nem gasto (RF8). A conversa em si não gera artefato, mas a resposta cita o material da escola.
    if (!reenvio && !(await this.trechos.existeMaterialDaSerie({ serieId: daTurma.serieId, disciplinaId }))) throw new DomainException(ErrorCode.SEM_MATERIAL_DA_SERIE)

    // Só o envio que gravou preenche: o reenvio da chave não roda o `aoGravar`.
    let gravadaEm: string | undefined
    let reaberta = false
    const { execucaoId } = await this.agendador.agendar({
      comando: 'propor_ferramenta',
      chaveEnvio: pedido.chaveEnvio,
      // A marca de "só conversar" é de lista fechada, e fica com a execução; o texto da professora, só na conversa.
      entradaDaExecucao: { tarefa: 'propor_ferramenta', ...(pedido.resposta === undefined ? {} : { resposta: pedido.resposta }) },
      // A mensagem de quem pediu fica na requisição, na mesma transação do `pendente`: a execução a relê pelo id.
      aoGravar: async (tx, execucaoId) => {
        const conversas = new ConversaRepository(tx)
        if (indicada === undefined) gravadaEm = await conversas.create(tituloDaConversa(pedido.texto))
        else {
          // De novo, e com a linha presa até o fim da transação: a conversa pode ter sido apagada depois da primeira conferência.
          reaberta = (await exigirDoAnoEmCurso(conversas, indicada, { trava: 'update' })).reaberta
          gravadaEm = indicada
        }
        await conversas.saveDoUsuario(gravadaEm, execucaoId, { texto: pedido.texto, turmaId, disciplinaId })
      },
    })
    // Depois da transação: o envio desfeito não conta.
    if (reaberta) this.#reabertas.add(1, { [ROTULO_ESCOLA]: requireEscolaId() })
    return { execucaoId, conversaId: gravadaEm ?? (await this.#conversaDaChave(pedido.chaveEnvio)) }
  }
}
