import { AuditoriaRecorder, DomainException, METRICS, ROTULO_ESCOLA, requestSessao, requireEscolaId, summarizeError, LIMITES_DO_HISTOGRAMA_HTTP_S, type Database, type DatabaseTransaction, type LoggerBase, type Meter } from '@educa/core'
import {
  ErrorCode,
  InvariantException,
  conteudoDeAtividadeSchema,
  folhasResponseSchema,
  leituraResponseSchema,
  questoesDaProva,
  reimpressaoResponseSchema,
  type FolhasResponse,
  type LancarRespostasLido,
  type LeituraResponse,
  type LerFolhaLido,
  type MotivoDoPdfOcupado,
  type ReimpressaoResponse,
  type SituacaoDaFolha,
} from '@educa/shared'
import { nomeDoArquivoDoPdf } from '../../artefato/pdf-do-artefato.js'
import { AtividadeAplicadaRepository } from '../atividade-aplicada/atividade-aplicada.repository.js'
import { readOrdem, type OrdemDaProva } from '../minha-atividade/ordem-da-prova.js'
import { cederOEventLoop, generateCadernosEmPdf, type AlunoDoCaderno, type Ceder, type CadernosGerados, type ProvaDosCadernos } from './cadernos-em-pdf.js'
import { novoCodigoDaFolha } from './codigo-da-folha.js'
import { FolhasRepository } from './folhas.repository.js'
import type { LimiteDoPdf } from './limite-do-pdf.js'
import { mesmasMarcas, paraAPosicaoDoCaderno, paraANumeracaoOriginal, type MarcaNaPosicao } from './marcas.js'
import { RespostasDoPapelRepository, type RespostaParaGravar } from './respostas-do-papel.repository.js'

const registro = new AuditoriaRecorder()

/** O que a leitura de uma folha fez (a métrica `prova_papel.leitura` e o log): conjunto fechado, nunca o aluno, a prova nem o código. */
export type ResultadoDaLeitura = 'gravada' | 'repetida' | 'substituida' | 'diferente' | 'recusada'

/** O gerador do PDF: o de produção é `generateCadernosEmPdf`, e o teste injeta o que espera uma promessa, o que lança e o que espia o que recebe. */
export type GeradorDeCadernos = (prova: ProvaDosCadernos, alunos: readonly AlunoDoCaderno[], ceder: Ceder) => Promise<CadernosGerados>

/** Em quantos segundos o cliente tenta de novo, por motivo: o PDF do próprio usuário termina logo; o da escola e o da instância dependem dos outros. */
const ESPERA_DO_PDF_OCUPADO_SEGUNDOS: Readonly<Record<MotivoDoPdfOcupado, number>> = { usuario: 5, escola: 15, instancia: 10 }

export interface ProvaNoPapelServiceOptions {
  readonly limite: LimiteDoPdf
  readonly medidor: Meter
  readonly logger: LoggerBase
  readonly gerador?: GeradorDeCadernos | undefined
}

/** O dia da prova, como a coordenação e a professora o leem: dia, mês e ano, no fuso de São Paulo (o da escola, D28). */
const DIA_DA_PROVA = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric' })

/**
 * A prova no papel, do lado das folhas (prova-no-papel, 3.0 e 4.0; RF2, RF3, RF4 e RF14; Tech Spec §4, §5 passos 2 e 3, §6 e §7c): a lista de quem tem folha, a reimpressão e o PDF dos cadernos e das folhas (`cadernos`, com os três limites e as três métricas). Só o professor da turma e da disciplina. Duas recusas, cada uma com um corpo só (regra 10, item 6):
 * a **aplicação** que ele não alcança (de outra escola, de outra turma, de outra disciplina, a online, a encerrada na reimpressão, a inexistente) responde `NAO_ENCONTRADO`; o **`alunoId`** que não é desta prova (de outra turma, de outra escola, quem não é
 * aluno, o inexistente) responde `FOLHA_NAO_E_DESTA_PROVA`, o código que a 5.0 usa também para o código de folha antigo. O id fora do formato é `NAO_ENCONTRADO`, da validação da rota. Nada que sai daqui leva versão, ordem, gabarito nem explicação, e nada vem de IA:
 * a situação `manual` é a da resposta lançada por professor ou coordenação (`registrada_por`), nunca a de um modelo.
 */
export class ProvaNoPapelService {
  readonly #limite: LimiteDoPdf
  readonly #logger: LoggerBase
  readonly #gerador: GeradorDeCadernos
  readonly #duracao: ReturnType<Meter['createHistogram']>
  readonly #atraso: ReturnType<Meter['createHistogram']>
  readonly #recusas: ReturnType<Meter['createCounter']>
  readonly #leituras: ReturnType<Meter['createCounter']>

  constructor(
    private readonly banco: Database,
    opcoes: ProvaNoPapelServiceOptions,
  ) {
    this.#limite = opcoes.limite
    this.#logger = opcoes.logger
    this.#gerador = opcoes.gerador ?? generateCadernosEmPdf
    // Os três instrumentos nascem uma vez: o SDK devolve o mesmo armazenamento para o mesmo nome, e o único rótulo de duração e de atraso é a escola.
    this.#duracao = opcoes.medidor.createHistogram(METRICS.duracaoDoPdfDoPapel, { unit: 's', description: 'Duração do PDF dos cadernos da prova no papel, por escola', advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_HTTP_S } })
    this.#atraso = opcoes.medidor.createHistogram(METRICS.atrasoDoPdfDoPapel, { unit: 's', description: 'Maior trecho do PDF dos cadernos sem ceder o event loop, por escola', advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_HTTP_S } })
    this.#recusas = opcoes.medidor.createCounter(METRICS.recusaDoPdfDoPapel, { description: 'PDFs dos cadernos recusados pelo limite, por escola e motivo' })
    this.#leituras = opcoes.medidor.createCounter(METRICS.leituraDaFolhaDoPapel, { description: 'Leituras de folha da prova no papel, por escola e resultado' })
  }

  /** `GET …/papel/folhas`: um aluno por linha, com a situação e as contagens (RF14). Serve a prova aberta e a encerrada. */
  async folhas(aplicacaoId: string): Promise<FolhasResponse> {
    const folhas = new FolhasRepository(this.banco)
    const aplicacao = await folhas.aplicacao(aplicacaoId)
    if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const alunos = await folhas.lista(aplicacaoId, aplicacao.turmaId)
    const quantos = (situacao: SituacaoDaFolha): number => alunos.filter((aluno) => aluno.situacao === situacao).length
    return folhasResponseSchema.parse({ questoes: aplicacao.questoes, alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } })
  }

  /**
   * `POST …/papel/folhas/:alunoId/reimpressao` (RF4): troca o código da folha ativa, na mesma versão, e o antigo deixa de valer; ao aluno sem folha (o que entrou depois), dá a primeira, na versão de menos folhas. Tudo na ordem de travas
   * da §7c: `for share` na aplicação (aberta), depois `for update` na folha ativa. **Em paralelo, o segundo pedido devolve o código que o primeiro criou**: a folha que ele esperava já foi substituída e não casa mais com o `for update`, então
   * ele relê a ativa em vez de trocá-la de novo; e a primeira folha de dois pedidos é a do `ON CONFLICT … DO NOTHING`, sem `23505`.
   */
  async reimprimir(aplicacaoId: string, alunoId: string): Promise<ReimpressaoResponse> {
    const codigo = await this.banco.transaction(async (tx) => {
      const folhas = new FolhasRepository(tx)
      const aplicacao = await folhas.aplicacaoTravada(aplicacaoId)
      // Depois de encerrar não se reimprime: a leitura acabou, e o lote já foi corrigido (RF4: "até encerrar").
      if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      const ativa = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
      if (ativa !== undefined) {
        await folhas.substituir(ativa.id)
        const nova = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: ativa.versao, codigo: novoCodigoDaFolha() })
        if (nova === undefined) throw new InvariantException('folha nova não gravada')
        return nova.codigo
      }
      const daVez = await folhas.folhaAtiva(aplicacaoId, alunoId)
      if (daVez !== undefined) return daVez.codigo
      // Sem folha ativa: a primeira só para quem está na turma de agora. O de outra turma, o de outra escola e o inexistente respondem igual.
      // Na segunda chamada, só o convocado (§6): o aluno da turma que tem folha na original ou ficou de fora do convite responde o mesmo `404`.
      const daTurma = (await new AtividadeAplicadaRepository(tx).alunosDaTurmaEntre(aplicacao.turmaId, [alunoId])).has(alunoId)
      const convocado = await folhas.canGanharAPrimeiraFolha(aplicacaoId, alunoId)
      if (!daTurma || !convocado) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
      const criada = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: await folhas.versaoComMenosFolhas(aplicacaoId), codigo: novoCodigoDaFolha() })
      if (criada !== undefined) return criada.codigo
      // O outro pedido do mesmo aluno gravou a folha primeiro: vale a dele.
      const dele = await folhas.folhaAtiva(aplicacaoId, alunoId)
      if (dele === undefined) throw new InvariantException('folha ativa sumiu depois do conflito')
      return dele.codigo
    })
    return reimpressaoResponseSchema.parse({ codigo })
  }

  /**
   * `PUT …/papel/leituras/:codigo` (RF6, RF7 e RF11; Tech Spec §4, §5 passo 5 e §7c): grava as marcas de uma folha lida, levadas da posição do caderno à numeração original, com a origem (`conferida` ou `leitura`) e o professor da sessão como autor.
   * A ordem de travas é a da §7c: `for share` na aplicação, depois `for update` na folha ativa do código; a tentativa e as respostas só depois.
   * - **As cinco recusas respondem o mesmo `404`** (`FOLHA_NAO_E_DESTA_PROVA`): o código de outra prova, de outra turma, da escola B, o substituído e o da prova encerrada, o inexistente também. A aplicação que o professor não alcança segue `NAO_ENCONTRADO`.
   * - **Folha sem tentativa**: cria a tentativa (`envio = 'papel'`, iniciada e enviada) e as respostas. **Mesmas marcas por posição** (a `conferida` não conta): `200`, nada muda, nem a origem. **Outras marcas**: `409 LEITURA_DIFERENTE` com as gravadas, na
   *   posição do caderno; com `substituir`, troca as respostas e audita `prova_papel.leitura_substituida`, com o aluno como alvo e sem letras.
   * - Posição que a prova não tem é `ENTRADA_INVALIDA`, e nada é gravado.
   * Cada leitura entra na métrica `prova_papel.leitura` por resultado, e o log leva só os ids.
   */
  async readFolha(aplicacaoId: string, codigo: string, pedido: LerFolhaLido): Promise<LeituraResponse> {
    const escolaId = requireEscolaId()
    const countLeitura = (resultado: ResultadoDaLeitura): void => this.#leituras.add(1, { [ROTULO_ESCOLA]: escolaId, resultado })
    try {
      const { alunoId, resultado: tipo } = await this.banco.transaction(async (tx) => {
        const folhas = new FolhasRepository(tx)
        const aplicacao = await folhas.aplicacaoTravada(aplicacaoId)
        if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        // A prova encerrada responde como o código que não é dela: a leitura acabou, e o lote já foi corrigido.
        if (aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
        const folha = await folhas.folhaDoCodigoTravada(aplicacaoId, codigo)
        if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
        const ordem = await this.#ordemDaVersao(folhas, aplicacaoId, folha.versao)
        // A conferência vira a origem (`conferida`, ou `leitura` sem dúvida); a posição que a prova não tem é `ENTRADA_INVALIDA` aqui, antes de qualquer escrita.
        const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ conferida, ...resposta }): RespostaParaGravar => ({ ...resposta, origem: conferida ? 'conferida' : 'leitura' }))
        const resultado = await this.#save(tx, aplicacaoId, folha.alunoId, ordem, pedido, paraGravar)
        return { alunoId: folha.alunoId, resultado }
      })
      countLeitura(tipo)
      this.#logger.info({ evento: 'prova_papel.leitura', escolaId, aplicacaoId, alunoId, tipo })
      return leituraResponseSchema.parse({ alunoId })
    } catch (erro) {
      // Só o erro esperado do domínio entra na métrica: o `409` é "diferente", e o resto (a folha que não é desta prova, a posição que a prova não tem, a aplicação que o professor não alcança) é "recusada". O que quebrou por defeito sobe sem contar.
      if (erro instanceof DomainException) countLeitura(erro.codigo === ErrorCode.LEITURA_DIFERENTE ? 'diferente' : 'recusada')
      throw erro
    }
  }

  /**
   * `PUT …/papel/alunos/:alunoId/respostas` (RF12; Tech Spec §4, §5 passo 5, §6 e §7c): o professor lança à mão as letras de um aluno, **na posição do caderno dele**, com a origem `manual` e a sessão como autora. A ordem de travas é a da leitura: `for share` na aplicação,
   * depois `for update` na **folha ativa do aluno**; a tentativa e as respostas só depois. Tudo o que a leitura faz com as marcas vale aqui (`#save`): sem tentativa, cria a tentativa `papel` e grava; **as mesmas marcas** (a origem não conta), `204` sem mudar nada, nem a origem
   * que já estava (uma folha lida e lançada com as mesmas letras continua `leitura`); **outras marcas**, `409 LEITURA_DIFERENTE` com as gravadas na posição do caderno, ou, com `substituir`, a troca, auditada em `prova_papel.leitura_substituida` (o aluno como alvo, sem letras).
   * - **Só quem tem folha ativa nesta aplicação**: o aluno sem folha, o de outra turma, o da escola B, o que não é aluno e o inexistente respondem o mesmo `404 FOLHA_NAO_E_DESTA_PROVA`, e nada é gravado. O transferido depois da prova vale pela folha dele (Tech Spec §6).
   * - **Prova encerrada** responde `NAO_ENCONTRADO`, como a reimpressão: o lote já foi corrigido e as respostas não mudam mais. A aplicação que o professor não alcança responde o mesmo.
   * - Posição que a prova não tem é `ENTRADA_INVALIDA`, e nada é gravado.
   */
  async lancar(aplicacaoId: string, alunoId: string, pedido: LancarRespostasLido): Promise<void> {
    await this.banco.transaction(async (tx) => {
      const { ordem } = await this.#folhaDoAlunoTravada(tx, aplicacaoId, alunoId)
      // A origem é sempre `manual`: o corpo não tem `conferida` (o contrato é estrito), e a posição que a prova não tem é `ENTRADA_INVALIDA` aqui, antes de qualquer escrita.
      const paraGravar = paraANumeracaoOriginal(pedido.marcas, ordem).map(({ questao, alternativa, anulada }): RespostaParaGravar => ({ questao, alternativa, anulada, origem: 'manual' }))
      await this.#save(tx, aplicacaoId, alunoId, ordem, pedido, paraGravar)
    })
  }

  /**
   * `DELETE …/papel/alunos/:alunoId/respostas` (RF12; Tech Spec §4 e §7c): desfaz a tentativa do aluno e as respostas dela (folhas trocadas entre colegas: desfazem-se as duas e lança-se à mão pelo caderno de cada um). Mesmas travas e mesmas recusas do `lancar`: exige a folha
   * ativa do aluno e a prova aberta. **A folha fica**: o código dela segue valendo e a leitura grava de novo. Sem tentativa, `204` sem mudar nada **e sem auditoria**; com ela, audita `prova_papel.respostas_desfeitas` (o aluno como alvo, sem letras), uma vez por tentativa desfeita.
   */
  async desfazer(aplicacaoId: string, alunoId: string): Promise<void> {
    await this.banco.transaction(async (tx) => {
      await this.#folhaDoAlunoTravada(tx, aplicacaoId, alunoId)
      if (await new RespostasDoPapelRepository(tx).desfazer(aplicacaoId, alunoId)) await registro.save(tx, 'prova_papel.respostas_desfeitas', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
    })
  }

  /**
   * As duas primeiras travas da §7c para as rotas de `alunoId` (o lançamento à mão e o desfazer): a aplicação em `for share`, **aberta**, e a folha ativa do aluno em `for update`. Devolve a ordem do caderno dele, que o lançamento usa e o desfazer ignora. Nada é escrito antes.
   */
  async #folhaDoAlunoTravada(tx: DatabaseTransaction, aplicacaoId: string, alunoId: string): Promise<{ readonly ordem: OrdemDaProva }> {
    const folhas = new FolhasRepository(tx)
    const aplicacao = await folhas.aplicacaoTravada(aplicacaoId)
    // Depois de encerrar não se lança nem se desfaz: o lote já foi corrigido.
    if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const folha = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
    if (folha === undefined) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
    return { ordem: await this.#ordemDaVersao(folhas, aplicacaoId, folha.versao) }
  }

  async #ordemDaVersao(folhas: FolhasRepository, aplicacaoId: string, versao: number): Promise<OrdemDaProva> {
    const ordem = readOrdem(await folhas.ordemDaVersao(aplicacaoId, versao))
    if (ordem === null) throw new InvariantException('versão da prova sem ordem')
    return ordem
  }

  /**
   * A gravação que a leitura e o lançamento à mão repartem (Tech Spec §5, passo 5), **sob as travas de quem chama**: sem tentativa, cria e grava; com as **mesmas marcas por posição** (a origem não conta), não muda nada; com outras, `409` sem `substituir`, e com ele troca
   * as respostas e audita `prova_papel.leitura_substituida` (o aluno como alvo, sem letras).
   */
  async #save(tx: DatabaseTransaction, aplicacaoId: string, alunoId: string, ordem: OrdemDaProva, pedido: { readonly marcas: readonly MarcaNaPosicao[]; readonly substituir: boolean }, paraGravar: readonly RespostaParaGravar[]): Promise<'gravada' | 'repetida' | 'substituida'> {
    const respostas = new RespostasDoPapelRepository(tx)
    if (!(await respostas.hasTentativa(aplicacaoId, alunoId))) {
      await respostas.createTentativa(aplicacaoId, alunoId)
      await respostas.saveRespostas(aplicacaoId, alunoId, paraGravar)
      return 'gravada'
    }
    const anteriores = paraAPosicaoDoCaderno(await respostas.respostas(aplicacaoId, alunoId), ordem)
    if (mesmasMarcas(anteriores, pedido.marcas)) return 'repetida'
    if (!pedido.substituir) throw new DomainException(ErrorCode.LEITURA_DIFERENTE, undefined, undefined, undefined, anteriores)
    await respostas.substituir(aplicacaoId, alunoId, paraGravar)
    await registro.save(tx, 'prova_papel.leitura_substituida', { entidadeId: alunoId, depois: { atividadeAplicadaId: aplicacaoId } })
    return 'substituida'
  }

  /**
   * `GET …/papel/cadernos.pdf?alunoId=` (RF2 e RF3; Tech Spec §4, §5 passo 3 e §7c): o caderno e a folha de cada aluno **com folha ativa**, em ordem alfabética, ou só os do `alunoId`. A ordem das coisas:
   * 1. o **alcance** da aplicação (`NAO_ENCONTRADO`), com uma consulta pequena: quem não a alcança nunca toma vaga;
   * 2. os **três limites**, nesta ordem (instância, usuário, escola): recusado, `PDF_OCUPADO` com o motivo e o `Retry-After`, e nada é lido;
   * 3. sob as vagas, e **soltas no mesmo `finally`**: a prova e os alunos com folha (o `alunoId` sem folha ativa nesta aplicação, de outra turma, da escola B ou inexistente responde um só `FOLHA_NAO_E_DESTA_PROVA`; sem nenhum aluno com folha, `NAO_ENCONTRADO`)
   *    e o gerador, que cede o event loop entre os alunos.
   * O gerador recebe as questões **sem gabarito nem explicação** (`questoesDaProva` copia campo a campo) e nada diz a versão. A duração entra na métrica com qualquer desfecho, e o atraso do event loop, quando o PDF sai.
   */
  async cadernos(aplicacaoId: string, alunoId?: string): Promise<{ readonly nome: string; readonly bytes: Buffer }> {
    const folhas = new FolhasRepository(this.banco)
    if ((await folhas.aplicacao(aplicacaoId)) === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const escolaId = requireEscolaId()
    const tentativa = await this.#limite.ocupar(requestSessao().usuarioId, escolaId)
    if ('motivo' in tentativa) {
      const tipo = tentativa.motivo
      this.#recusas.add(1, { [ROTULO_ESCOLA]: escolaId, motivo: tipo })
      this.#logger.warn({ evento: 'prova_papel.pdf_recusado', escolaId, aplicacaoId, tipo })
      throw new DomainException(ErrorCode.PDF_OCUPADO, undefined, ESPERA_DO_PDF_OCUPADO_SEGUNDOS[tentativa.motivo], tentativa.motivo)
    }
    const inicio = performance.now()
    try {
      const prova = await folhas.prova(aplicacaoId)
      if (prova === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      const doPapel = await folhas.alunosParaImprimir(aplicacaoId, alunoId)
      if (doPapel.length === 0) throw new DomainException(alunoId === undefined ? ErrorCode.NAO_ENCONTRADO : ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
      if (prova.abreEm === null) throw new InvariantException('prova no papel sem janela')
      const conteudo = conteudoDeAtividadeSchema.parse(prova.conteudo)
      const alunos = doPapel.map((aluno): AlunoDoCaderno => {
        const ordem = readOrdem(aluno.ordem)
        if (ordem === null) throw new InvariantException('versão da prova sem ordem')
        return { nome: aluno.nome, codigo: aluno.codigo, ordem }
      })
      const gerado = await this.#gerador({ titulo: prova.titulo, turma: prova.turma, dia: DIA_DA_PROVA.format(prova.abreEm), questoes: questoesDaProva(conteudo) }, alunos, cederOEventLoop)
      this.#atraso.record(gerado.maiorTrechoMs / 1_000, { [ROTULO_ESCOLA]: escolaId })
      return { nome: nomeDoArquivoDoPdf(`cadernos ${prova.titulo}`), bytes: gerado.pdf }
    } catch (erro) {
      // O erro esperado do domínio (o `404`) segue sem log próprio; o que quebrou o gerador ou a leitura vira uma linha só com os ids, sem nome, código nem professor.
      if (!(erro instanceof DomainException)) this.#logger.error({ evento: 'prova_papel.pdf_falhou', escolaId, aplicacaoId, erro: summarizeError(erro) })
      throw erro
    } finally {
      // A duração primeiro: se a devolução lançar, o erro dela sobe, mas a medida do PDF (inclusive o que falhou) já está registrada.
      this.#duracao.record((performance.now() - inicio) / 1_000, { [ROTULO_ESCOLA]: escolaId })
      await tentativa.vagas.release()
    }
  }
}
