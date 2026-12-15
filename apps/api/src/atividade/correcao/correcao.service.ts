import { ANULADA, CorrecaoDeObjetivaRepository, DomainException, AuditoriaRecorder, GabaritoRepository, SuspensaoRepository, comOGabarito, exigirFuncaoAtiva, gabaritoDesatualizado, gabaritoDoArtefato, gabaritoDoLote, type CorrecaoDoGabaritoComAutor, type Database, type DatabaseTransaction, type RespostaDaQuestao, type RespostasDaTentativa } from '@educa/core'
import {
  ErrorCode,
  conteudoDeAtividadeSchema,
  destaquesAbertosSchema,
  loteApresentadoSchema,
  correcaoDoLoteResponseSchema,
  destaqueAbertoResponseSchema,
  loteAprovadoResponseSchema,
  InvariantException,
  type DestaquesAbertos,
  type DiscursivasDaTela,
  type DiscursivasPendentes,
  type LoteApresentado,
  type OrigemDaCorrecao,
  type QuestaoObjetiva,
  type CorrecaoDoLoteResponse,
  type DestaqueAbertoResponse,
  type LoteAprovadoResponse,
  type RecorrecaoDaTela,
} from '@educa/shared'
import { ContestacaoRepository } from '../contestacao/contestacao.repository.js'
import { CorrecaoRepository, type CorrecaoLida, type LoteLido, type ValidacaoLida } from './correcao.repository.js'
import type { LoteReadMarker } from './lote-read-marker.js'
import { alunosQueMudaram, discursivasApresentadas, discursivasDoLote, loteApresentado, marcaDoApresentado, recorrecaoApresentada, questoesRecorrigidas, ultimaCorrecaoDaQuestao, type Recorrecao } from './lote.js'

const registro = new AuditoriaRecorder()

/** Sem discursiva pendente: a atividade sem discursiva não tem o que esperar, e a com discursiva só libera a aprovação com todas as contagens em zero. */
const nenhumaDiscursivaPendente = (pendentes: DiscursivasPendentes | undefined): boolean => pendentes === undefined || Object.values(pendentes).every((quantas) => quantas === 0)

/** O lote como o servidor o monta, das linhas de `correcao`: as correções, com o nome, e o que a validação guarda. */
interface LoteMontado {
  readonly questoes: readonly QuestaoObjetiva[]
  /** O lote vigente não está no gabarito efetivo: o que a tela chama de "Corrigir de novo". */
  readonly gabaritoDesatualizado: boolean
  readonly correcoes: readonly CorrecaoLida[]
  readonly apresentado: LoteApresentado
  /** Como as respostas de cada aluno entraram: só no lote da prova no papel. */
  readonly origens: ReadonlyMap<string, OrigemDaCorrecao> | undefined
  /** Só o lote **recorrigido** (o gabarito dele difere do que ele toma por base): as questões que mudaram e, com lote aprovado a substituir, quem mudou de acerto contra ele. */
  readonly recorrecao: Recorrecao | undefined
  /** As correções do gabarito da aplicação, com quem as fez e quando: de onde a tela tira o autor da recorreção. */
  readonly correcoesDoGabarito: readonly CorrecaoDoGabaritoComAutor[]
  /** Só a atividade com discursiva: as contagens que o diálogo de aprovar mostra e que o registro da validação guarda (só com o id de quem corrigiu). */
  readonly discursivas: DiscursivasDaTela | undefined
}

/**
 * A coluna "Saiu da aba" só existe na prova **online** avaliativa (D70): a prova no papel é sempre avaliativa, mas não tem aba de prova, e a tela não a mostra. O que o registro da validação guarda é o que foi
 * mostrado (D56), e por isso o lote do papel nem manda a contagem nem grava `saidaDaAbaMostrada` (prova-no-papel, 17.0).
 */
const mostraASaidaDaAba = (lote: Pick<LoteLido, 'avaliativa' | 'modo'>): boolean => lote.avaliativa && lote.modo !== 'papel_foto'

/**
 * A correção de um aluno como a professora da turma a vê (D34): o nome e as contagens. Nenhuma nota (D46). **As saídas da aba vão só no lote da avaliativa online** (`comSaidas`; D70, D88): na atividade
 * sem prova o campo nem existe. É a contagem da tentativa daquele aluno **naquela prova**, nunca somada entre provas, e não entra em destaque, em ordem nem em decisão.
 */
const correcaoDoAluno = (lida: CorrecaoLida, comSaidas: boolean, origens: ReadonlyMap<string, OrigemDaCorrecao> | undefined) => {
  const origem = origens?.get(lida.alunoId)
  return {
    alunoId: lida.alunoId,
    nome: lida.nome,
    acertos: lida.acertos,
    total: lida.total,
    emBranco: lida.emBranco,
    ...(comSaidas ? { saidasDaAba: lida.saidasDaAba } : {}),
    ...(origem === undefined ? {} : { origem }),
  }
}

const destaqueParaATela = (lida: CorrecaoLida, comSaidas: boolean, origens: ReadonlyMap<string, OrigemDaCorrecao> | undefined) => ({
  ...correcaoDoAluno(lida, comSaidas, origens),
  motivos: lida.destaques,
  abertoEm: lida.destaqueAbertoEm?.toISOString() ?? null,
})

/** O registro da validação como a tela o recebe: a cópia do que foi apresentado e aberto. Quem confirmou e já foi eliminado sai sem nome. */
function validacaoParaATela(lida: ValidacaoLida): unknown {
  return {
    id: lida.id,
    apresentado: loteApresentadoSchema.parse(lida.apresentado),
    aberto: destaquesAbertosSchema.parse(lida.aberto),
    confirmadaPor: lida.nomeDeQuemConfirmou === null ? null : { id: lida.confirmadaPor, nome: lida.nomeDeQuemConfirmou },
    confirmadaEm: lida.confirmadaEm.toISOString(),
  }
}

/** A entrega do lote, no formato comum das entregas (`entregaSchema`). */
function entregaParaATela(lote: LoteLido): unknown {
  return {
    id: lote.entregaId,
    tipo: 'lote_de_correcao',
    funcao: 'correcao_de_objetiva',
    estado: lote.estado,
    turmaId: lote.turmaId,
    titulo: lote.titulo,
    artefatoId: null,
    atividadeAplicadaId: lote.atividadeAplicadaId,
    criadaEm: lote.criadaEm.toISOString(),
    decididaEm: lote.decididaEm?.toISOString() ?? null,
    decididaPor: lote.decididaPor === null || lote.nomeDeQuemDecidiu === null ? null : { id: lote.decididaPor, nome: lote.nomeDeQuemDecidiu },
    justificativa: lote.justificativa,
  }
}

/** As questões do lote **no gabarito com que ele foi corrigido** (`gabaritoDoLote`): o que o relatório, a abertura do destaque e o registro da validação mostram, e nunca o do artefato quando um professor o corrigiu depois. */
const questoesDoLote = (lote: Pick<LoteLido, 'conteudo' | 'gabarito'>): { questoes: QuestaoObjetiva[]; doArtefato: number[] } => {
  const { questoes } = conteudoDeAtividadeSchema.parse(lote.conteudo)
  const doArtefato = gabaritoDoArtefato(questoes)
  return { questoes: comOGabarito(questoes, gabaritoDoLote(lote.gabarito, doArtefato)), doArtefato }
}

const respostasCorrigidas = (questoes: readonly QuestaoObjetiva[], respostas: RespostasDaTentativa) =>
  questoes.map((questao, indice) => {
    const marcada = respostas.get(indice + 1)
    // A anulada da prova no papel não tem alternativa e não é "em branco": diz que foi anulada e conta como errada (prova-no-papel, 7.0).
    if (marcada === ANULADA) return { questao: indice + 1, alternativa: null, gabarito: questao.gabarito, correta: false, anulada: true as const }
    const alternativa = marcada ?? null
    return { questao: indice + 1, alternativa, gabarito: questao.gabarito, correta: alternativa === questao.gabarito }
  })

/**
 * A correção do lote para a professora, a abertura dos destaques e a aprovação com o registro da validação (MVP, A3;
 * D33, D56; regra 70, itens 1, 3 e 6).
 *
 * - **Só a professora com vínculo confirmado na turma do lote e na disciplina do artefato** lê, abre e aprova. Lote de
 *   outra turma, de outra disciplina, de outra escola e o inexistente respondem o mesmo `NAO_ENCONTRADO`.
 * - **O que a validação guarda é montado no servidor**, das linhas de `correcao`, pela mesma função que monta o que
 *   `GET …/correcao` mostra. O corpo da aprovação é vazio e estrito: nada do cliente entra no registro.
 * - **A aprovação exige a leitura**: a professora precisa ter recebido a correção deste lote, e o que ela recebeu
 *   precisa ser o que o servidor monta agora (`LoteReadMarker`). Sem isso, `CONFLITO`, e nada é gravado.
 * - **A aprovação exige todos os destaques abertos**: sem isso, `DESTAQUES_NAO_ABERTOS`, sem validação gravada e com
 *   a entrega ainda pendente. O gatilho do banco é a segunda barreira.
 * - **Validação e aprovação na mesma transação**, com a entrega travada: dois cliques gravam uma validação, uma
 *   aprovação e uma auditoria; o segundo responde `ENTREGA_JA_DECIDIDA`.
 * - **Só uma pessoa aprova.** O autor é o usuário da sessão; não há job, execução nem rotina que chame `aprovarLote`.
 * - **Com `correcao_de_objetiva` suspensa na escola, o lote pendente não se aprova** (`FUNCAO_SUSPENSA`; AIA da correção,
 *   1.7 e 6.5): ele continua pendente, e a rejeição, que é pela entrega, continua valendo. Retomada a função, volta a se
 *   aprovar. Só quem alcança o lote, e com ele ainda pendente, recebe esse código.
 */
export class CorrecaoService {
  constructor(
    private readonly banco: Database,
    private readonly leitura: LoteReadMarker,
  ) {}

  async #build(banco: Database | DatabaseTransaction, correcoes: CorrecaoRepository, lote: LoteLido): Promise<LoteMontado> {
    const { questoes, doArtefato } = questoesDoLote(lote)
    const doLote = await correcoes.correcoesDoLote(lote.entregaId)
    const registros = await new GabaritoRepository(banco).registrosDaAplicacao(lote.atividadeAplicadaId)
    const objetivas = new CorrecaoDeObjetivaRepository(banco)
    const respostas = await objetivas.respostasPorAluno(lote.atividadeAplicadaId)
    // A origem das respostas só existe na prova no papel (RF16): a online não tem, e o registro dela fica como era.
    const origens = lote.modo === 'papel_foto' ? await objetivas.origemPorAluno(lote.atividadeAplicadaId) : undefined
    const recorrecao = await this.#recorrecao(correcoes, lote, doArtefato, doLote)
    const discursivas = await this.#discursivas(correcoes, lote, doLote.map(({ alunoId }) => alunoId))
    return {
      questoes,
      gabaritoDesatualizado: gabaritoDesatualizado(lote.estado, lote.gabarito, doArtefato, registros),
      correcoes: doLote,
      apresentado: loteApresentado({
        questoes,
        alunosDaTurma: lote.alunosDaTurma,
        correcoes: doLote,
        respostas,
        saidaDaAbaMostrada: mostraASaidaDaAba(lote),
        ...(origens === undefined ? {} : { origens }),
        ...(recorrecao === undefined ? {} : { recorrecao: recorrecaoApresentada(recorrecao) }),
        ...(discursivas === undefined ? {} : { discursivas: discursivasApresentadas(discursivas) }),
      }),
      origens,
      recorrecao,
      correcoesDoGabarito: registros,
      discursivas,
    }
  }

  /**
   * As contagens das discursivas (RF15), das linhas de `correcao_discursiva` e de `resposta_discursiva`, **a mesma conta** para o `GET …/correcao` e para o que a validação guarda. Só a atividade com discursiva as tem. Lê a versão mais nova de cada
   * resposta, aprovada ou pendente: é o que o aluno passa a ler quando o lote é aprovado. Só conta; nenhum texto, nível ou devolutiva sai daqui (D55).
   */
  async #discursivas(correcoes: CorrecaoRepository, lote: LoteLido, alunosDoLote: readonly string[]): Promise<DiscursivasDaTela | undefined> {
    const { discursivas } = conteudoDeAtividadeSchema.parse(lote.conteudo)
    if (discursivas === undefined) return undefined
    // No papel não há texto a ler: as contagens saem dos lançamentos.
    const escritas = lote.modo === 'papel_foto' ? undefined : await correcoes.escritasDaAplicacao(lote.atividadeAplicadaId)
    const ultimas = await correcoes.ultimasCorrecoesDiscursivas(lote.atividadeAplicadaId)
    const nomes = await correcoes.nomesDe([...new Set(ultimas.map(({ corrigidaPor }) => corrigidaPor))])
    return discursivasDoLote({ alunosDoLote, discursivas: discursivas.length, escritas, ultimas, nomes })
  }

  /** Só a atividade com discursiva (RF11): quantas respostas esperam o professor em cada uma, pelo número dela, que vem depois das objetivas. No papel, a conta é dos alunos do lote sem lançamento. */
  async #pendentesPorDiscursiva(correcoes: CorrecaoRepository, lote: LoteLido): Promise<DiscursivasPendentes | undefined> {
    const { questoes, discursivas } = conteudoDeAtividadeSchema.parse(lote.conteudo)
    if (discursivas === undefined) return undefined
    return correcoes.discursivasPendentes(lote.atividadeAplicadaId, discursivas.map((_, indice) => questoes.length + indice + 1), lote.modo === 'papel_foto' ? lote.entregaId : undefined)
  }

  /** Quantas respostas do lote ainda esperam o professor, somadas as discursivas: a mesma conta que o `GET …/correcao` mostra. Zero é o que libera a aprovação. */
  async #discursivasPendentes(correcoes: CorrecaoRepository, lote: LoteLido): Promise<number> {
    return Object.values((await this.#pendentesPorDiscursiva(correcoes, lote)) ?? {}).reduce((soma, quantas) => soma + quantas, 0)
  }

  /**
   * A recorreção do lote (correcao-e-atencao, 5.0; Tech Spec, seção 4): as questões em que o gabarito dele difere do que ele **toma por base**, que é o do lote aprovado que ele substitui, ou, sem esse, o do artefato. Com o aprovado, quem mudou de
   * acerto é contado **contra o aprovado**, e não contra a versão anterior do pendente. Sem diferença, não há recorreção (o lote de antes da F6d e o que nasceu no gabarito do artefato não a têm).
   */
  async #recorrecao(correcoes: CorrecaoRepository, lote: LoteLido, doArtefato: readonly number[], doLote: readonly CorrecaoLida[]): Promise<LoteMontado['recorrecao']> {
    const gabaritoAgora = gabaritoDoLote(lote.gabarito, doArtefato)
    if (lote.substituiId === null) {
      const questoes = questoesRecorrigidas(doArtefato, gabaritoAgora)
      return questoes.length === 0 ? undefined : { questoes }
    }
    const substituido = await correcoes.loteSubstituido(lote.substituiId, lote.atividadeAplicadaId)
    // A FK composta de `substitui_id` (escola e aplicação) garante que o lote existe no escopo; sem ele, o dado está corrompido e a tela cai, não só a recorreção.
    if (substituido === undefined) throw new InvariantException('lote substituído não achado')
    const questoes = questoesRecorrigidas(gabaritoDoLote(substituido.gabarito, doArtefato), gabaritoAgora)
    if (questoes.length === 0) return undefined
    return { questoes, substituicao: { substitui: lote.substituiId, alunosQueMudaram: alunosQueMudaram(await correcoes.correcoesDoLote(substituido.entregaId), doLote) } }
  }

  /** A recorreção como a tela a lê: cada questão com quem a corrigiu e quando, e a lista de quem mudou. A lista por aluno **não** vai para o `apresentado` (regra 20, item 2): o registro da validação guarda só quantos. */
  #recorrecaoDaTela(montado: LoteMontado, recorrecao: Recorrecao): RecorrecaoDaTela {
    return {
      questoes: recorrecao.questoes.map(({ numero, de, para }) => {
        const corrigida = ultimaCorrecaoDaQuestao(montado.correcoesDoGabarito, numero, para)
        // `gabarito_corrigido` só recebe linhas novas (a última da questão vale), inclusive a que devolve a alternativa de antes: a alternativa de agora de uma questão que difere da base sempre tem uma linha, com autor e hora (`recorrecao.int.test.ts` cobre a leitura do efetivo).
        if (corrigida === undefined) throw new InvariantException('correção do gabarito do lote não achada')
        return { numero, de, para, corrigidoPor: corrigida.nome === null ? null : { nome: corrigida.nome }, corrigidoEm: corrigida.corrigidoEm.toISOString() }
      }),
      ...(recorrecao.substituicao === undefined ? {} : { substitui: recorrecao.substituicao.substitui, alunosQueMudaram: [...recorrecao.substituicao.alunosQueMudaram] }),
    }
  }

  async read(atividadeAplicadaId: string): Promise<CorrecaoDoLoteResponse> {
    const correcoes = new CorrecaoRepository(this.banco)
    const lote = await correcoes.loteDaAplicacao(atividadeAplicadaId)
    if (lote === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const montado = await this.#build(this.banco, correcoes, lote)
    const validacao = await correcoes.validacao(lote.entregaId)
    const destaques = montado.correcoes.filter((correcao) => correcao.destaques.length > 0)
    const destaquesAbertos = destaques.filter((destaque) => destaque.destaqueAbertoEm !== null).length
    // Só as desta aplicação, só as abertas, só a contagem por questão: o aluno e a alternativa estão em `GET …/contestacoes`.
    const contestacoesAbertas = await new ContestacaoRepository(this.banco).abertasPorQuestao(lote.atividadeAplicadaId)
    const discursivasPendentes = await this.#pendentesPorDiscursiva(correcoes, lote)
    const resposta = correcaoDoLoteResponseSchema.parse({
      atividadeAplicadaId: lote.atividadeAplicadaId,
      titulo: lote.titulo,
      entrega: { id: lote.entregaId, estado: lote.estado },
      modo: lote.modo,
      resumo: montado.apresentado.resumo,
      destaques: destaques.map((destaque) => destaqueParaATela(destaque, mostraASaidaDaAba(lote), montado.origens)),
      outras: montado.correcoes.filter((correcao) => correcao.destaques.length === 0).map((correcao) => correcaoDoAluno(correcao, mostraASaidaDaAba(lote), montado.origens)),
      destaquesAbertos,
      podeAprovar: lote.estado === 'pendente' && destaquesAbertos === destaques.length && nenhumaDiscursivaPendente(discursivasPendentes),
      validacao: validacao === undefined ? null : validacaoParaATela(validacao),
      gabaritoDesatualizado: montado.gabaritoDesatualizado,
      ...(montado.recorrecao === undefined ? {} : { recorrecao: this.#recorrecaoDaTela(montado, montado.recorrecao) }),
      contestacoesAbertas,
      ...(discursivasPendentes === undefined ? {} : { discursivasPendentes }),
      ...(montado.discursivas === undefined ? {} : { discursivas: montado.discursivas }),
    })
    // Só o lote pendente tem aprovação pela frente; e só depois de a resposta estar montada e válida a leitura conta.
    if (lote.estado === 'pendente') await this.leitura.registrar(lote.entregaId, marcaDoApresentado(montado.apresentado))
    return resposta
  }

  async openDestaque(atividadeAplicadaId: string, alunoId: string): Promise<DestaqueAbertoResponse> {
    const aberto = await this.banco.transaction(async (tx) => {
      const correcoes = new CorrecaoRepository(tx)
      const lote = await correcoes.loteDaAplicacao(atividadeAplicadaId, true)
      if (lote === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      let [destaque] = await correcoes.correcoesDoLote(lote.entregaId, alunoId)
      // O aluno sem correção neste lote e o que não é destaque respondem igual ao inexistente.
      if (destaque === undefined || destaque.destaques.length === 0) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      if (destaque.destaqueAbertoEm === null) {
        // Depois da decisão, nenhuma correção do lote muda: o que não foi aberto antes não se abre mais.
        if (lote.estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
        if (await correcoes.openDestaque(lote.entregaId, alunoId)) {
          await registro.save(tx, 'correcao.destaque_aberto', { entidadeId: lote.entregaId, depois: { atividadeAplicadaId: lote.atividadeAplicadaId, alunoId, motivos: destaque.destaques } })
        }
        ;[destaque] = await correcoes.correcoesDoLote(lote.entregaId, alunoId)
        if (destaque === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      }
      const { questoes } = questoesDoLote(lote)
      const objetivas = new CorrecaoDeObjetivaRepository(tx)
      const respostas = (await objetivas.respostasPorAluno(lote.atividadeAplicadaId, alunoId)).get(alunoId) ?? new Map<number, RespostaDaQuestao>()
      // O mesmo corte do cálculo: o instante em que o lote nasceu, sem a aplicação dele.
      const historico = await objetivas.historicoAprovado([alunoId], lote.disciplinaId, { antes: lote.criadaEm, excetoAplicacaoId: lote.atividadeAplicadaId })
      const origens = lote.modo === 'papel_foto' ? await objetivas.origemPorAluno(lote.atividadeAplicadaId, alunoId) : undefined
      return { destaque, comSaidas: mostraASaidaDaAba(lote), origens, respostas: respostasCorrigidas(questoes, respostas), historico: historico.map(({ titulo, acertos, total }) => ({ titulo, acertos, total })) }
    })
    return destaqueAbertoResponseSchema.parse({ respostas: aberto.respostas, historico: aberto.historico, destaque: destaqueParaATela(aberto.destaque, aberto.comSaidas, aberto.origens) })
  }

  /**
   * O recorrigido substitui o aprovado: o anterior passa a `substituida` **antes** de este virar `aprovada` (o índice único recusa os dois aprovados juntos), na mesma transação. Sem o aprovado no estado, a leitura da tela mudou: `CONFLITO`.
   */
  async #substituirOAprovado(correcoes: CorrecaoRepository, lote: LoteLido): Promise<void> {
    if (lote.substituiId !== null && !(await correcoes.substituir(lote.substituiId, lote.atividadeAplicadaId))) throw new DomainException(ErrorCode.CONFLITO)
  }

  async aprovarLote(entregaId: string): Promise<LoteAprovadoResponse> {
    // Lida antes da transação: a entrega não fica travada à espera do Redis.
    const marcaLida = await this.leitura.marcaLida(entregaId)
    const aprovado = await this.banco.transaction(async (tx) => {
      const correcoes = new CorrecaoRepository(tx)
      const lote = await correcoes.lockLote(entregaId)
      if (lote === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      if (lote.estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
      // Lida na própria transação, para não pedir outra conexão com o lote travado. Só vê a suspensão já confirmada quando a consulta roda: gravar a suspensão não disputa a trava do lote, e a que chega depois daqui não segura esta aprovação.
      await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
      // Conferido **depois** das duas travas (a aplicação em `for key share`, o lote em `for update`): a correção em curso, que segura a aplicação em `for update`, já terminou, e a que chega depois espera esta aprovação. Nada se grava antes disto.
      if ((await this.#discursivasPendentes(correcoes, lote)) > 0) throw new DomainException(ErrorCode.DISCURSIVAS_PENDENTES)

      const montado = await this.#build(tx, correcoes, lote)
      // Validação efetiva (D56): quem aprova leu a correção deste lote, e leu o que vai ficar registrado como apresentado.
      if (marcaLida !== marcaDoApresentado(montado.apresentado)) throw new DomainException(ErrorCode.CONFLITO)

      const destaques = montado.correcoes.filter((correcao) => correcao.destaques.length > 0)
      const aberto: DestaquesAbertos = destaques
        .flatMap((destaque) => (destaque.destaqueAbertoEm === null ? [] : [{ alunoId: destaque.alunoId, abertoEm: destaque.destaqueAbertoEm.toISOString() }]))
        .sort((a, b) => (a.alunoId < b.alunoId ? -1 : a.alunoId > b.alunoId ? 1 : 0))
      if (aberto.length < destaques.length) throw new DomainException(ErrorCode.DESTAQUES_NAO_ABERTOS)

      const validacaoId = await correcoes.saveValidacao(lote, loteApresentadoSchema.parse(montado.apresentado), destaquesAbertosSchema.parse(aberto))
      await this.#substituirOAprovado(correcoes, lote)
      // As versões pendentes das discursivas viram aprovadas **na mesma transação** da validação, com o id dela: a aprovada que um lote anterior já tinha segue com a `validacao_id` dela.
      await correcoes.aprovarDiscursivas(lote.atividadeAplicadaId, validacaoId)
      if (!(await correcoes.aprovar(entregaId))) throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
      await registro.save(tx, 'lote.aprovado', {
        entidadeId: entregaId,
        antes: { estado: 'pendente' },
        depois: {
          estado: 'aprovada',
          atividadeAplicadaId: lote.atividadeAplicadaId,
          turmaId: lote.turmaId,
          validacaoId,
          corrigidos: montado.correcoes.length,
          destaques: destaques.length,
          destaquesAbertos: aberto.length,
          ...(lote.substituiId === null ? {} : { substituiu: lote.substituiId }),
        },
      })
      const [aprovada, validacao] = [await correcoes.lote(entregaId), await correcoes.validacao(entregaId)]
      if (aprovada === undefined || validacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      return { aprovada, validacao }
    })
    return loteAprovadoResponseSchema.parse({ entrega: entregaParaATela(aprovado.aprovada), validacao: validacaoParaATela(aprovado.validacao) })
  }
}
