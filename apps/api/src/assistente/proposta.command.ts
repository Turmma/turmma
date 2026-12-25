import { DomainException, LLMError, proporFerramenta, trazTextoColadoNaConversa, type AssistenteInput, type Database, type DatabaseTransaction } from '@educa/core'
import { ErrorCode, TAMANHO_MAXIMO_DO_PEDIDO, conteudoDaMensagemDoAgenteSchema, conteudoDaMensagemDoUsuarioSchema, conteudoDoTurnoDoAgenteSchema, cortarEmCaracteres, type ExecucaoInput, type ResultadoGravado } from '@educa/shared'
import { contextoDaTarefa } from '../ia/contexto-da-tarefa.js'
import type { EntradaDaTarefa, ExecucaoCommand, ExecucaoLida, Preparado, SaidaDaTarefa } from '../ia/execucao-command.js'
import type { TrechoDoMaterial, TrechoSearch } from '../material/trecho-search.js'
import { exigirCitacoesEntregues } from './citacoes.js'
import { ConversaRepository, type MensagemGravada, type PerguntaDaExecucao } from './conversa.repository.js'
import { TurmaDoProfessorRepository } from './turma-do-professor.repository.js'

/** Quantos trechos do material acompanham a mensagem do professor (o teto de `assistenteInputSchema`). */
export const TRECHOS_NA_CONVERSA = 6
/** Quantas mensagens anteriores acompanham a nova (o teto da tarefa). Cada uma vai cortada no tamanho do pedido (`TAMANHO_MAXIMO_DO_PEDIDO`). */
export const TURNOS_ANTERIORES_NA_CONVERSA = 8

/**
 * A leitura da conversa antes da pergunta não tem limite, de propósito: um texto colado em qualquer ponto dela decide o modo conservador. Quem a contém
 * é o limite de pedidos de IA, o `statement_timeout` do banco e o expurgo pela retenção.
 */
const A_CONVERSA_INTEIRA = Number.MAX_SAFE_INTEGER

/** O texto de uma mensagem gravada, para acompanhar a próxima como turno anterior. */
function turnoAnterior(mensagem: MensagemGravada): AssistenteInput['turnosAnteriores'][number] {
  const texto = mensagem.autor === 'usuario' ? conteudoDaMensagemDoUsuarioSchema.parse(mensagem.conteudo).texto : conteudoDoTurnoDoAgenteSchema.parse(mensagem.conteudo).texto
  return { autor: mensagem.autor === 'usuario' ? 'professor' : 'assistente', texto: cortarEmCaracteres(texto, TAMANHO_MAXIMO_DO_PEDIDO) }
}

/**
 * A conversa da pergunta, antes dela e sem as de outra (que pode ter virado a mais recente depois do `202`, RF1). Lidas todas as falas, da mais nova
 * para a mais antiga: ao modelo vão só os últimos turnos, mas um texto colado em qualquer ponto dela a deixa sem modelo (`cenarios.md` da F7, §5, item 4).
 */
async function conversaAteAPergunta(conversa: ConversaRepository, pergunta: PerguntaDaExecucao) {
  const falas = await conversa.anteriores(pergunta.threadId, pergunta.id, A_CONVERSA_INTEIRA, { soFalas: true })
  return {
    turnosAnteriores: falas.slice(0, TURNOS_ANTERIORES_NA_CONVERSA).reverse().map(turnoAnterior),
    conversaComTextoColado: falas.some((fala) => fala.autor === 'usuario' && trazTextoColadoNaConversa(turnoAnterior(fala).texto)),
  }
}

/** O que a execução leu antes de chamar o modelo, e que a conclusão usa: a pergunta gravada e os trechos entregues. */
export interface LidoDaProposta {
  readonly pergunta: PerguntaDaExecucao
  readonly entregues: readonly TrechoDoMaterial[]
}

/**
 * O Assistente de ensino (MVP, A2; D18, D55): responde em texto, ou propõe a ferramenta. A proposta **não gera nada**: gerar
 * é outro pedido, depois de a professora escolher. A turma e a disciplina da proposta são as da mensagem dela, nunca do
 * modelo. Pedido de julgar texto de aluno, ou de dar nota, é recusado por regra fixa da tarefa, e a resposta que trouxer
 * nota é recusada na conferência da saída: nada é gravado.
 */
export class ProporFerramentaCommand implements ExecucaoCommand<EntradaDaTarefa<typeof proporFerramenta>, SaidaDaTarefa<typeof proporFerramenta>, LidoDaProposta> {
  readonly tarefa = proporFerramenta
  readonly fila = 'ferramenta' as const

  constructor(
    private readonly banco: Database,
    private readonly trechos: TrechoSearch,
  ) {}

  /**
   * Roda depois do `202`, no contexto de quem pediu. A pergunta é a **gravada** com a execução (no reenvio com a mesma
   * chave, vale a que entrou na conversa), o vínculo é conferido de novo e o material da série também: o que saiu do
   * alcance entre o `202` e agora falha a execução, sem trecho, sem modelo e sem consumo (RF8).
   */
  async preparar(execucao: ExecucaoLida): Promise<Preparado<EntradaDaTarefa<typeof proporFerramenta>, LidoDaProposta>> {
    // O agendador já conferiu que a execução é da tarefa deste comando.
    const gravada = execucao.entrada as Extract<ExecucaoInput, { tarefa: 'propor_ferramenta' }>
    const conversa = new ConversaRepository(this.banco)
    const pergunta = await conversa.perguntaDaChave(execucao.chaveEnvio)
    // A conversa apagada depois do `202` não chega à busca nem ao modelo; a já expurgada não tem mais a pergunta.
    if (pergunta === undefined || (await conversa.propria(pergunta.threadId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const turma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(pergunta.turmaId, pergunta.disciplinaId)
    if (turma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    if (!(await this.trechos.existeMaterialDaSerie({ serieId: turma.serieId, disciplinaId: pergunta.disciplinaId }))) throw new DomainException(ErrorCode.SEM_MATERIAL_DA_SERIE)
    const mensagem = conteudoDaMensagemDoUsuarioSchema.parse(pergunta.conteudo).texto
    const { turnosAnteriores, conversaComTextoColado } = await conversaAteAPergunta(conversa, pergunta)
    // "Só conversar" (D18): a marca gravada com a execução. A resposta é sobre o último pedido dela, e é para ele
    // que se buscam os trechos: a fala "só conversar" não diz de que assunto se trata.
    const semProposta = gravada.resposta === 'so_conversar'
    const ultimoPedido = turnosAnteriores.findLast((turno) => turno.autor === 'professor')?.texto
    const buscadas = semProposta && ultimoPedido !== undefined ? [ultimoPedido, mensagem] : [mensagem]
    const entregues = await this.#trechosDaBusca(buscadas, conversaComTextoColado, { disciplinaId: pergunta.disciplinaId, serieId: turma.serieId })
    return {
      lido: { pergunta, entregues },
      entrada: {
        mensagem,
        contexto: contextoDaTarefa(turma),
        trechos: entregues.map(({ materialId, pagina, texto }) => ({ materialId, pagina, texto })),
        turnosAnteriores,
        ...(semProposta ? { semProposta } : {}),
        ...(conversaComTextoColado ? { conversaComTextoColado } : {}),
      },
    }
  }

  /** O texto colado não vai à busca, como não vai ao modelo (D55), e a conversa que o teve também não: o que sai é a resposta fixa, sem página. */
  async #trechosDaBusca(buscadas: readonly string[], conversaComTextoColado: boolean, alcance: { disciplinaId: string; serieId: string }): Promise<readonly TrechoDoMaterial[]> {
    if (conversaComTextoColado || buscadas.some(trazTextoColadoNaConversa)) return []
    return this.trechos.find({ texto: buscadas.join(' '), ...alcance, limite: TRECHOS_NA_CONVERSA })
  }

  async concluir(saida: SaidaDaTarefa<typeof proporFerramenta>, { pergunta, entregues }: LidoDaProposta, tx: DatabaseTransaction, execucaoId: string): Promise<ResultadoGravado> {
    if (saida.tipo === 'texto') exigirCitacoesEntregues(saida.citacoes, entregues)
    // A `classificacao` é a leitura que o modelo fez do pedido, e já fez o efeito dela no `ajustar` da tarefa: não se grava (F7, 11.0).
    const { classificacao: _classificacao, ...resposta } = saida
    // A turma e a disciplina da proposta são as da mensagem do professor: o modelo não conhece id nenhum.
    const conteudo = conteudoDaMensagemDoAgenteSchema.safeParse(
      resposta.tipo === 'texto' ? resposta : { ...resposta, proposta: { ferramenta: resposta.proposta.ferramenta, parametros: { ...resposta.proposta.parametros, turmaId: pergunta.turmaId, disciplinaId: pergunta.disciplinaId } } },
    )
    if (!conteudo.success) throw new LLMError('IA_SAIDA_INVALIDA')
    const conversas = new ConversaRepository(tx)
    // De novo, e com a linha presa: a conversa apagada enquanto o modelo respondia não recebe a resposta, e quem apaga agora espera.
    if ((await conversas.propria(pergunta.threadId, { trava: 'no key update' })) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    return { tipo: 'mensagem', mensagemId: await conversas.saveDoAgente(pergunta.threadId, execucaoId, conteudo.data) }
  }
}
