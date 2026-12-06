import { DomainException, LLMError, adaptarAtividade, tituloDaVersaoAdaptada, type Database, type DatabaseTransaction } from '@educa/core'
import { ErrorCode, conteudoDeAtividadeDoModeloSchema, type AdaptacaoAplicada, type ConteudoDeAtividade, type ExecucaoInput, type ResultadoGravado } from '@educa/shared'
import { EntregaRepository } from '../entrega/entrega.repository.js'
import type { EntradaDaTarefa, ExecucaoCommand, ExecucaoLida, Preparado, SaidaDaTarefa } from '../ia/execucao-command.js'
import { ArtefatoRepository, type ArtefatoLido } from './artefato.repository.js'
import { atividadeNoGabaritoEfetivo, atividadeOriginal, exigirAdaptacaoFiel, exigirMaterialEmUso, semAExplicacaoDoGabaritoAnterior } from './conferencia.js'

/** O que a execução leu antes de chamar o modelo, e que a conclusão confere: o original, o que a professora pediu e o artefato de que partiu. */
export interface LidoDaAdaptacao {
  readonly original: ConteudoDeAtividade
  readonly adaptacao: AdaptacaoAplicada
  readonly artefatoId: string
}

/**
 * Adaptar uma atividade (D35, D67): a versão adaptada e a entrega **`pendente`** nascem na mesma transação, depois de
 * conferido que o gabarito, as habilidades e as citações são os do original (regra 70, item 3). Aprovar é da pessoa, em
 * `POST /v1/entregas/:id/decidir`: nada aqui decide, e a execução não grava autor de decisão.
 *
 * **A discursiva não vai ao modelo** (discursiva-e-redacao; D55): o modelo recebe só as objetivas, e a versão copia as discursivas do artefato relido sob a trava, como o professor as escreveu. A atividade sem objetiva
 * (discursivas ou redação) ganha a versão **sem chamar o modelo**, com a entrega `pendente` do mesmo jeito.
 */
export class AdaptarAtividadeCommand implements ExecucaoCommand<EntradaDaTarefa<typeof adaptarAtividade>, SaidaDaTarefa<typeof adaptarAtividade>, LidoDaAdaptacao> {
  readonly tarefa = adaptarAtividade
  readonly fila = 'ferramenta' as const

  constructor(private readonly banco: Database) {}

  /**
   * Relê pelo id da execução a entrada **gravada** (e não a do corpo de um reenvio) e o artefato dela no alcance: é `jsonb`
   * sem FK. Entre o `202` e a execução a licença pode vencer ou a edição ser trocada: o texto do material só vai ao
   * modelo se ainda estiver em uso.
   */
  async preparar(execucao: ExecucaoLida): Promise<Preparado<EntradaDaTarefa<typeof adaptarAtividade>, LidoDaAdaptacao>> {
    // O agendador já conferiu que a execução é da tarefa deste comando.
    const gravada = execucao.entrada as Extract<ExecucaoInput, { tarefa: 'adaptar_atividade' }>
    const origem = await new ArtefatoRepository(this.banco).porId(gravada.artefatoId)
    if (origem === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const adaptacao: AdaptacaoAplicada = { tipos: gravada.tipos, ...(gravada.tempoExtraPercentual === undefined ? {} : { tempoExtraPercentual: gravada.tempoExtraPercentual }) }
    const artefatos = new ArtefatoRepository(this.banco)
    // O modelo recebe a atividade no gabarito **efetivo**: se um professor corrigiu o gabarito depois da aprovação, a versão nasce com o de agora (correcao-e-atencao, 9.0; Tech Spec, seção 5.7).
    const original = atividadeNoGabaritoEfetivo(atividadeOriginal(origem), await artefatos.correcoesDoGabarito(origem.id))
    await exigirMaterialEmUso(artefatos, original)
    // O que vai ao modelo é montado campo a campo, só com as objetivas: a discursiva não tem por onde entrar.
    const objetivas = { tipo: original.tipo, titulo: original.titulo, questoes: original.questoes }
    return { entrada: { conteudo: objetivas, adaptacao }, lido: { original, adaptacao, artefatoId: origem.id }, ...(original.questoes.length === 0 ? { semModelo: true as const } : {}) }
  }

  async concluir(saida: SaidaDaTarefa<typeof adaptarAtividade>, lido: LidoDaAdaptacao, tx: DatabaseTransaction, execucaoId: string): Promise<ResultadoGravado> {
    const adaptada = conteudoDeAtividadeDoModeloSchema.safeParse(saida)
    if (!adaptada.success) throw new LLMError('IA_SAIDA_INVALIDA')
    // O original relido dentro da transação, **com o artefato travado** (`for update`; classificacao-bncc, 11.0): é a turma **dele**, e não a do pedido, que a versão e a entrega levam, e a troca da habilidade de uma questão toma a
    // mesma trava. A troca que chegou antes já está no que se lê aqui (a versão repete a habilidade trocada); a que chega depois espera o commit da versão e responde `CONFLITO` (P8).
    // Há uma terceira janela: a troca que acontece **enquanto o modelo gera** (depois do `preparar`, que leu o original, e antes deste `concluir`). O original relido aqui já tem a habilidade nova e a versão gerada repete a antiga:
    // `exigirAdaptacaoFiel` recusa com `IA_SAIDA_INVALIDA`, nenhuma versão nasce, e pedir a adaptação de novo lê o original já trocado. É seguro (nada vai à turma) e está escrito em `cenarios.md`, "Troca pelo professor".
    const origem = await this.#origemTravada(tx, lido)
    // O efetivo é relido aqui, com o artefato travado: a correção do gabarito toma a mesma trava (Tech Spec, seção 5.1). A que chegou **enquanto o modelo gerava** deixa a versão no gabarito de antes, e a conferência a recusa (`IA_SAIDA_INVALIDA`):
    // nenhuma versão nasce, nada vai à turma, e pedir a adaptação de novo lê o gabarito corrigido.
    const doModelo = atividadeOriginal(origem)
    exigirAdaptacaoFiel(atividadeNoGabaritoEfetivo(doModelo, await new ArtefatoRepository(tx).correcoesDoGabarito(origem.id)), adaptada.data, lido.adaptacao)
    // Na questão que um professor corrigiu, o que o modelo devolver como explicação não é gravado: ele pode repetir a antiga ou escrever outra, e nenhuma foi conferida por ninguém contra o gabarito novo.
    const objetivas = semAExplicacaoDoGabaritoAnterior(doModelo, adaptada.data)
    // As discursivas são as do artefato relido agora, sob a trava: a edição que chegou enquanto o modelo gerava entra na versão.
    return this.#saveVersao(tx, origem, { ...objetivas, ...(doModelo.discursivas === undefined ? {} : { discursivas: doModelo.discursivas }) }, execucaoId)
  }

  /** A atividade sem objetiva: a versão é a cópia do artefato relido sob a trava, com o título e a adaptação pedida. */
  async concluirSemModelo(lido: LidoDaAdaptacao, tx: DatabaseTransaction, execucaoId: string): Promise<ResultadoGravado> {
    const origem = await this.#origemTravada(tx, lido)
    const doProfessor = atividadeOriginal(origem)
    return this.#saveVersao(tx, origem, { ...doProfessor, titulo: tituloDaVersaoAdaptada(doProfessor.titulo), adaptacao: lido.adaptacao }, execucaoId)
  }

  async #origemTravada(tx: DatabaseTransaction, lido: LidoDaAdaptacao): Promise<ArtefatoLido> {
    const origem = await new ArtefatoRepository(tx).porIdTravado(lido.artefatoId)
    if (origem === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    return origem
  }

  async #saveVersao(tx: DatabaseTransaction, origem: ArtefatoLido, conteudo: ConteudoDeAtividade, execucaoId: string): Promise<ResultadoGravado> {
    const artefatoId = await new ArtefatoRepository(tx).create({ turmaId: origem.turmaId, disciplinaId: origem.disciplinaId, conteudo, execucaoId, origemId: origem.id })
    // A entrega nasce pendente, aqui, junto da versão: ou ficam as duas, ou nenhuma.
    const entregaId = await new EntregaRepository(tx).createDaVersaoAdaptada({ turmaId: origem.turmaId, artefatoId, execucaoId })
    return { tipo: 'artefato', artefatoId, entregaId }
  }
}
