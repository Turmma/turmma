import { DomainException, LIMITES_DO_HISTOGRAMA_HTTP_S, METRICS, requestSessao, requireEscolaId, ROTULO_ESCOLA, type LoggerBase, type Meter } from '@educa/core'
import { ErrorCode } from '@educa/shared'
import { ESPERA_DO_PDF_OCUPADO_SEGUNDOS, type LimiteDoPdf } from '../atividade/prova-no-papel/limite-do-pdf.js'
import { generatePdfDoArtefato } from './pdf-do-artefato.js'

/** O gerador do PDF do artefato: o de produção é `generatePdfDoArtefato`, e o teste injeta o que espera uma promessa ou o que lança. */
export type GeradorDoPdfDoArtefato = typeof generatePdfDoArtefato

export interface ExportacaoDoPdfOptions {
  readonly limite: LimiteDoPdf
  readonly medidor: Meter
  readonly logger: LoggerBase
  readonly gerador?: GeradorDoPdfDoArtefato | undefined
}

/**
 * O PDF do artefato dentro da requisição, atrás de três limites e medido por escola (discursiva-e-redacao, 3.0; Tech Spec §7c, "PDF"; regra 80, itens 1, 3 e 10). O limite é o `LimiteDoPdf` dos cadernos da prova no papel, com
 * contadores próprios: a instância, o usuário (um por vez) e a escola (três ao mesmo tempo). Recusado, `PDF_OCUPADO` com o motivo e o `Retry-After`. **Quem chama já conferiu o alcance**: quem não alcança o artefato nunca toma vaga.
 * A duração entra na métrica com qualquer desfecho, e o maior trecho sem ceder o event loop, quando o PDF sai. Rótulo, só a escola.
 */
export class ExportacaoDoPdf {
  readonly #duracao: ReturnType<Meter['createHistogram']>
  readonly #atraso: ReturnType<Meter['createHistogram']>

  constructor(private readonly opcoes: ExportacaoDoPdfOptions) {
    this.#duracao = opcoes.medidor.createHistogram(METRICS.duracaoDoPdfDoArtefato, { unit: 's', description: 'Duração do PDF do artefato, por escola', advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_HTTP_S } })
    this.#atraso = opcoes.medidor.createHistogram(METRICS.atrasoDoPdfDoArtefato, { unit: 's', description: 'Maior trecho do PDF do artefato sem ceder o event loop, por escola', advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_HTTP_S } })
  }

  /** Gera o PDF sob as três vagas, soltas no `finally`. `ler` roda já sob elas: o recusado não faz as leituras do arquivo. */
  async exportar(artefatoId: string, ler: () => Promise<Parameters<GeradorDoPdfDoArtefato>>): Promise<Buffer> {
    const escolaId = requireEscolaId()
    const tentativa = await this.opcoes.limite.ocupar(requestSessao().usuarioId, escolaId)
    if ('motivo' in tentativa) {
      const tipo = tentativa.motivo
      this.opcoes.logger.warn({ evento: 'artefato.pdf_recusado', escolaId, artefatoId, tipo })
      throw new DomainException(ErrorCode.PDF_OCUPADO, undefined, ESPERA_DO_PDF_OCUPADO_SEGUNDOS[tipo], tipo)
    }
    const inicio = performance.now()
    try {
      const gerar = this.opcoes.gerador ?? generatePdfDoArtefato
      const { pdf, maiorTrechoMs } = await gerar(...(await ler()))
      this.#atraso.record(maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId })
      return pdf
    } finally {
      // A duração primeiro: se a devolução das vagas lançar, a medida do PDF (inclusive o que falhou) já está registrada.
      this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
      await tentativa.vagas.release()
    }
  }
}
