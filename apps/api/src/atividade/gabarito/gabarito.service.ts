import { AuditoriaRecorder, DomainException, METRICS, LIMITES_DO_HISTOGRAMA_HTTP_S, ROTULO_ESCOLA, corrigirLote, gabaritoDoArtefato, gabaritoEfetivo, requireEscolaId, type AplicacaoTravada, type Database, type Meter } from '@educa/core'
import { ErrorCode, conteudoDeAtividadeSchema, gabaritoCorrigidoResponseSchema, gabaritoLidoResponseSchema, type CorrigirGabaritoRequest, type GabaritoCorrigidoResponse, type GabaritoLidoResponse, type ResultadoDaRecorrecao } from '@educa/shared'
import type { FuncaoSuspensionCheck } from '../../ia/funcao-suspension-check.js'
import { CorrecaoDoGabaritoRepository, type AplicacaoDoArtefato } from './gabarito.repository.js'

const registro = new AuditoriaRecorder()

/**
 * Corrigir o gabarito de uma questão depois da correção (correcao-e-atencao, 6.0; PRD, RF2, RF4, seções 6 e 7; Tech Spec, seções 4, 5.1 e 7c; D56, D88). É **ato de uma pessoa**, sem IA: o lote que sai daqui
 * nasce pendente (ou é recalculado pendente), e nada vai ao aluno antes da nova aprovação (regra 70, itens 1 e 3).
 *
 * `correcao.gabarito.duracao` mede o `POST` inteiro, com qualquer desfecho, e `correcao.gabarito.recorrigidas` conta as aplicações em que ele escreveu um lote; o único rótulo é a escola (regra 20, item 9).
 */
export class CorrecaoDoGabaritoService {
  readonly #duracao: ReturnType<Meter['createHistogram']>
  readonly #recorrigidas: ReturnType<Meter['createCounter']>

  constructor(
    private readonly banco: Database,
    private readonly conferencia: FuncaoSuspensionCheck,
    medidor: Meter,
  ) {
    this.#duracao = medidor.createHistogram(METRICS.duracaoDaCorrecaoDoGabarito, { unit: 's', description: 'Duração da correção do gabarito, com a recorreção de todas as aplicações, por escola', advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_HTTP_S } })
    this.#recorrigidas = medidor.createCounter(METRICS.aplicacoesRecorrigidas, { description: 'Aplicações em que a correção do gabarito escreveu um lote para revisar, por escola' })
  }

  /** O que vale, o que já foi corrigido e onde a atividade foi aplicada, para a professora ver antes de confirmar. */
  async read(atividadeAplicadaId: string): Promise<GabaritoLidoResponse> {
    const gabarito = new CorrecaoDoGabaritoRepository(this.banco)
    const alvo = await gabarito.aplicacaoNoAlcance(atividadeAplicadaId)
    if (alvo === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const { questoes } = conteudoDeAtividadeSchema.parse(await gabarito.conteudoDoArtefato(alvo.originalId))
    const doArtefato = gabaritoDoArtefato(questoes)
    const correcoes = await gabarito.correcoes(alvo.originalId)
    const efetivo = gabaritoEfetivo(doArtefato, correcoes)
    const aplicacoes = await gabarito.aplicacoesNaTela(alvo.originalId)
    const abertas = await gabarito.abertasPorAlternativa(aplicacoes.filter((aplicacao) => aplicacao.vinculada).map((aplicacao) => aplicacao.atividadeAplicadaId))
    const deOutrasTurmas = await gabarito.abertasPorTurma(aplicacoes.filter((aplicacao) => !aplicacao.vinculada).map((aplicacao) => aplicacao.atividadeAplicadaId))
    return gabaritoLidoResponseSchema.parse({
      atividadeAplicadaId: alvo.id,
      questoes: doArtefato.map((gabaritoDoModelo, indice) => ({
        numero: indice + 1,
        gabaritoDoArtefato: gabaritoDoModelo,
        gabaritoEfetivo: efetivo[indice],
        correcoes: correcoes
          .filter((correcao) => correcao.questao === indice + 1)
          .map((correcao) => ({ anterior: correcao.anterior, alternativa: correcao.alternativa, corrigidoPor: correcao.nome === null ? null : { nome: correcao.nome }, corrigidoEm: correcao.corrigidoEm.toISOString() })),
        abertas: abertas.filter((aberta) => aberta.questao === indice + 1).map(({ alternativa, quantidade }) => ({ alternativa, quantidade })),
      })),
      aplicacoes: aplicacoes.map(({ atividadeAplicadaId: id, turmaId, turmaNome, estadoDoLote }) => ({ atividadeAplicadaId: id, turmaId, turmaNome, estadoDoLote })),
      abertasDeOutrasTurmas: deOutrasTurmas,
    })
  }

  async corrigir(atividadeAplicadaId: string, pedido: CorrigirGabaritoRequest): Promise<GabaritoCorrigidoResponse> {
    const escolaId = requireEscolaId()
    const inicio = performance.now()
    try {
      const { resposta, recorrigidas } = await this.#corrigir(atividadeAplicadaId, pedido)
      this.#recorrigidas.add(recorrigidas, { [ROTULO_ESCOLA]: escolaId })
      return resposta
    } finally {
      this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
    }
  }

  /**
   * **Uma transação** (Tech Spec, seção 5.1), nesta ordem: o alcance e o lote do `:id`; o artefato original travado; o efetivo relido; as aplicações do original e das adaptadas travadas por id; a correção
   * gravada; as contestações abertas da alternativa nova aceitas; cada encerrada recorrigida pelo mesmo miolo do encerrar (`corrigirLote`); e a auditoria, com o que a recorreção escreveu.
   *
   * A suspensão da função é consultada **antes** da transação, para não pedir outra conexão com as travas na mão: suspensa, o gabarito se grava e as contestações se aceitam, e a recorreção espera a função voltar.
   */
  async #corrigir(atividadeAplicadaId: string, { questao, alternativa }: CorrigirGabaritoRequest): Promise<{ resposta: GabaritoCorrigidoResponse; recorrigidas: number }> {
    const suspensa = await this.conferencia.estaSuspensa('correcao_de_objetiva')
    return this.banco.transaction(async (tx) => {
      const gabarito = new CorrecaoDoGabaritoRepository(tx)
      const alvo = await gabarito.aplicacaoNoAlcance(atividadeAplicadaId)
      if (alvo === undefined || !alvo.temLote) throw new DomainException(ErrorCode.NAO_ENCONTRADO)

      const { questoes } = conteudoDeAtividadeSchema.parse(await gabarito.lockArtefato(alvo.originalId))
      const anterior = gabaritoEfetivo(gabaritoDoArtefato(questoes), await gabarito.correcoes(alvo.originalId))[questao - 1]
      if (anterior === undefined) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
      if (anterior === alternativa) throw new DomainException(ErrorCode.GABARITO_JA_E_ESTE)

      const travadas: AplicacaoTravada[] = []
      for (const aplicacao of await gabarito.aplicacoesDoArtefato(alvo.originalId)) travadas.push(await this.#lock(gabarito, aplicacao))

      const correcaoId = await gabarito.save({ artefatoId: alvo.originalId, questao, alternativa, anterior })
      const aceitas = await gabarito.aceitarAbertas(travadas.map((aplicacao) => aplicacao.id), questao, alternativa, correcaoId)

      const aplicacoes: { atividadeAplicadaId: string; turmaId: string; resultado: ResultadoDaRecorrecao }[] = []
      const recorrigidas: string[] = []
      for (const aplicacao of travadas) {
        // A aberta não se corrige agora: encerra já no gabarito efetivo.
        const desfecho = aplicacao.estado === 'encerrada' ? await corrigirLote(tx, aplicacao, () => Promise.resolve(suspensa)) : 'sem_lote'
        if (desfecho === 'recorrigida') recorrigidas.push(aplicacao.id)
        // `ja_no_gabarito`: o lote vigente já está no gabarito que passou a valer (o aprovado de antes de um recorrigido rejeitado). Para quem pediu, a aplicação está recorrigida; nada foi escrito.
        aplicacoes.push({ atividadeAplicadaId: aplicacao.id, turmaId: aplicacao.turmaId, resultado: desfecho === 'ja_no_gabarito' ? 'recorrigida' : desfecho })
      }

      await registro.save(tx, 'gabarito.corrigido', { entidadeId: alvo.originalId, antes: { alternativa: anterior }, depois: { questao, alternativa, aplicacoesRecorrigidas: recorrigidas, contestacoesAceitas: aceitas } })
      return { resposta: gabaritoCorrigidoResponseSchema.parse({ questao, alternativa, aplicacoes, contestacoesAceitas: aceitas.length }), recorrigidas: recorrigidas.length }
    })
  }

  /**
   * A aberta em `for share`, a encerrada em `for update`. A que **encerrou enquanto esperávamos** o `for share` volta como encerrada, e sobe para `for update` antes de ser recorrigida: a trava segue a
   * aplicação como ela está depois da espera.
   *
   * A promoção só não vira deadlock porque nenhum outro caminho promove a trava da aplicação e nada **reabre** uma aplicação encerrada. Quem criar um desses (um "reabrir", ou outro `for share` que suba para
   * `for update`) revê esta ordem antes.
   */
  async #lock(gabarito: CorrecaoDoGabaritoRepository, { id, estado }: AplicacaoDoArtefato): Promise<AplicacaoTravada> {
    const travada = await gabarito.lock(id, estado === 'aberta' ? 'share' : 'update')
    return travada.estado === estado ? travada : gabarito.lock(id, 'update')
  }
}
