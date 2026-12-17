import { DomainException, AuditoriaRecorder, SuspensaoRepository, descartarDiscursivasPendentes, exigirFuncaoAtiva, type Database, type DatabaseTransaction } from '@educa/core'
import { ErrorCode, entregaResponseSchema, listaDeEntregasResponseSchema, type EntregasQuery, type DecidirEntregaRequest, type EntregaResponse, type ListaDeEntregasResponse } from '@educa/shared'
import { CorrecaoRepository, type LoteNoPapel } from '../atividade/correcao/correcao.repository.js'
import { paginar } from '../http/pagination.js'
import { EntregaRepository, type EntregaLida } from './entrega.repository.js'

const registro = new AuditoriaRecorder()

/**
 * O que a entrega do lote diz das discursivas (14.0; Tech Spec §4): só o lote cuja atividade tem discursiva. `pendentes` é a soma das respostas escritas que esperam a correção, e só na entrega `pendente`: a decidida já não espera
 * ninguém. Só número.
 */
function discursivasDaEntrega(lida: EntregaLida, pendentesPorAplicacao: ReadonlyMap<string, number>): { objetivas: number; pendentes: number } | undefined {
  if (lida.tipo !== 'lote_de_correcao' || lida.atividadeAplicadaId === null || (lida.discursivasDoLote ?? 0) === 0) return undefined
  return { objetivas: lida.objetivasDoLote ?? 0, pendentes: lida.estado === 'pendente' ? (pendentesPorAplicacao.get(lida.atividadeAplicadaId) ?? 0) : 0 }
}

/** O lote pendente com discursiva: o que a lista precisa para contar quantas respostas esperam o professor. */
type LoteComDiscursiva = EntregaLida & { readonly atividadeAplicadaId: string }

/** Os lotes **no papel** como a conta das pendentes os pede: os números das discursivas vêm depois dos das objetivas. */
function lotesDoPapel(lotes: readonly LoteComDiscursiva[]): LoteNoPapel[] {
  return lotes
    .filter((lida) => lida.modoDoLote === 'papel_foto')
    .map((lida) => ({ entregaId: lida.id, atividadeAplicadaId: lida.atividadeAplicadaId, numeros: Array.from({ length: Number(lida.discursivasDoLote) }, (_, indice) => (lida.objetivasDoLote ?? 0) + indice + 1) }))
}

/** A entrega como a tela a recebe (DTO explícito; regra 20, item 4). Quem decidiu e já foi eliminado sai sem nome. */
function paraATela(lida: EntregaLida, pendentesPorAplicacao: ReadonlyMap<string, number>): unknown {
  const discursivas = discursivasDaEntrega(lida, pendentesPorAplicacao)
  return {
    id: lida.id,
    tipo: lida.tipo,
    funcao: lida.funcao,
    estado: lida.estado,
    turmaId: lida.turmaId,
    titulo: lida.titulo,
    artefatoId: lida.artefatoId,
    atividadeAplicadaId: lida.atividadeAplicadaId,
    criadaEm: lida.criadaEm.toISOString(),
    decididaEm: lida.decididaEm?.toISOString() ?? null,
    decididaPor: lida.decididaPor === null || lida.nomeDeQuemDecidiu === null ? null : { id: lida.decididaPor, nome: lida.nomeDeQuemDecidiu },
    justificativa: lida.justificativa,
    ...(discursivas === undefined ? {} : { discursivas }),
  }
}

/**
 * As entregas que esperam a decisão do professor (MVP, A2; regra 70, itens 3 e 6): o que a IA produziu só vale depois
 * da aprovação registrada, com autor e data, e pode ser rejeitado com justificativa.
 *
 * - **Só o professor com vínculo confirmado na turma e na disciplina da entrega** lê e decide. A de outra turma, de
 *   outra disciplina da mesma turma, de outra escola e a inexistente respondem o mesmo `NAO_ENCONTRADO` (regra 10, item 6).
 * - **Decidir é uma vez só.** O `update` condicional grava a primeira decisão; a segunda, mesmo simultânea, responde
 *   `ENTREGA_JA_DECIDIDA`, não troca nada e não grava auditoria.
 * - **O lote de correção não se aprova por aqui** (`ENTRADA_INVALIDA`): a aprovação dele grava o registro da validação
 *   (D56), em `POST /v1/entregas/:id/aprovar-lote`. Rejeitar o lote é por aqui.
 * - **Com a função suspensa, a pendente só se rejeita** (D60; agentes, RF14), por qualquer origem da suspensão (a da coordenação, a da Turmma na escola ou em todas): aprovar a
 *   versão adaptada responde `FUNCAO_SUSPENSA` e nada se grava nem se audita; rejeitar não consulta a suspensão. A aprovação trava a entrega (`for update`) e só então lê a
 *   suspensão, na mesma conexão (`#conferirAAdaptacaoAtiva`): a suspensão que se confirma antes da leitura recusa a aprovação, e a que se confirma depois dela não a desfaz
 *   (a janela residual da Tech Spec §13). A já aprovada continua valendo, e retomada a função a pendente volta a se aprovar. O lote de correção tem a sua conferência, em
 *   `CorrecaoService.aprovarLote` (AIA da correção, 1.7).
 * - **Rejeitar o lote substituto descarta as versões pendentes das discursivas** (9.0; RF16), com `correcao_discursiva.descartada` na auditoria, sob a trava da aplicação e do lote: é o que cumpre a regra 70, item 3 (nada que o professor rejeitou chega ao aluno, que segue lendo a versão aprovada).
 * - **Só uma pessoa decide.** Não há job, execução nem rotina que chame `decidir`: o autor é o usuário da sessão.
 * - A auditoria `entrega.decidida` vai na mesma transação, sem a justificativa.
 */
export class EntregaService {
  constructor(private readonly banco: Database) {}

  async list(consulta: EntregasQuery): Promise<ListaDeEntregasResponse> {
    const linhas = await new EntregaRepository(this.banco).list({ ...consulta, ...(consulta.turmaId === undefined ? {} : { turmaId: consulta.turmaId.toLowerCase() }) })
    const { itens, proxima } = paginar(linhas, consulta.limite)
    // Uma consulta agregada para a página inteira, só das entregas pendentes de lote com discursiva: nenhuma leitura por entrega (regra 80, item 8).
    const comDiscursiva = itens.flatMap((lida) => (lida.estado === 'pendente' && lida.tipo === 'lote_de_correcao' && lida.atividadeAplicadaId !== null && (lida.discursivasDoLote ?? 0) > 0 ? [{ ...lida, atividadeAplicadaId: lida.atividadeAplicadaId }] : []))
    const pendentes = await new CorrecaoRepository(this.banco).pendentesPorAplicacao(comDiscursiva.map((lida) => lida.atividadeAplicadaId), lotesDoPapel(comDiscursiva))
    return listaDeEntregasResponseSchema.parse({ itens: itens.map((lida) => paraATela(lida, pendentes)), ...(proxima === undefined ? {} : { proxima }) })
  }

  /**
   * Rejeitar um lote de correção (só se chega aqui rejeitando: aprovar o lote é por `aprovar-lote`) segue o `lockLote` da aprovação (Tech Spec §5.6; regra 80, item 7): a aplicação em `for key share`, depois o lote em `for update`.
   * O lote substituto (o que nasceu da reabertura ou do gabarito corrigido, `substitui_id`) leva as versões pendentes das discursivas junto: o aluno segue na aprovada, e nada rejeitado lhe chega. O primeiro lote rejeitado deixa as pendentes
   * para o próximo. O descarte vem **depois** das duas travas: antes delas é o `40P01` contra a aprovação em curso.
   *
   * Quem chega depois da aprovação, ou depois de outra rejeição, relê o lote já decidido: a decisão condicional (`estado = 'pendente'`, em `decidir`) responde `ENTREGA_JA_DECIDIDA`, a transação inteira se desfaz e **nada se apaga**, nem a
   * versão pendente de um lote que nasceu depois.
   *
   * O lote passa por dois alcances: o do `EntregaRepository` (`porId`, em `decidir`) e o do `CorrecaoRepository` (`lockLote`: a turma e a disciplina do professor, só `lote_de_correcao`). Hoje são iguais, e **têm de continuar iguais**: se divergirem, a mesma
   * entrega responde `NAO_ENCONTRADO` por um caminho e decide pelo outro, e a resposta deixa de ser a mesma para o inexistente e o sem permissão (regra 10, item 6).
   */
  async #lockERejeitarOLote(tx: DatabaseTransaction, entregaId: string): Promise<void> {
    const lote = await new CorrecaoRepository(tx).lockLote(entregaId)
    if (lote === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    if (lote.substituiId !== null) await descartarDiscursivasPendentes(tx, lote.atividadeAplicadaId, entregaId)
  }

  /**
   * A aprovação da versão adaptada: trava a entrega, relê o estado dela e só então confere a suspensão da `adaptacao`, na mesma conexão. A decidida entre a primeira leitura e a trava
   * responde `ENTREGA_JA_DECIDIDA`, e não que a função está suspensa; a pendente com a função suspensa responde `FUNCAO_SUSPENSA` (409), antes de gravar qualquer coisa.
   */
  async #conferirAAdaptacaoAtiva(tx: DatabaseTransaction, entregas: EntregaRepository, entregaId: string): Promise<void> {
    const estado = await entregas.lock(entregaId)
    if (estado === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    if (estado !== 'pendente') throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
    await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'adaptacao')
  }

  async decidir(id: string, pedido: DecidirEntregaRequest): Promise<EntregaResponse> {
    const decidida = await this.banco.transaction(async (tx) => {
      const entregas = new EntregaRepository(tx)
      const pendente = await entregas.porId(id)
      if (pendente === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      if (pedido.decisao === 'aprovar' && pendente.tipo === 'lote_de_correcao') throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
      if (pendente.tipo === 'lote_de_correcao') await this.#lockERejeitarOLote(tx, id)
      // Só a versão adaptada chega aqui aprovando: o lote já saiu na linha de cima, com `ENTRADA_INVALIDA`. Rejeitar não consulta a suspensão.
      if (pedido.decisao === 'aprovar') await this.#conferirAAdaptacaoAtiva(tx, entregas, id)
      const estado = pedido.decisao === 'aprovar' ? 'aprovada' : 'rejeitada'
      const gravou = await entregas.decidir(id, estado, pedido.decisao === 'rejeitar' ? pedido.justificativa : null)
      if (!gravou) throw new DomainException(ErrorCode.ENTREGA_JA_DECIDIDA)
      await registro.save(tx, 'entrega.decidida', {
        entidadeId: id,
        antes: { estado: 'pendente' },
        depois: { tipo: pendente.tipo, funcao: pendente.funcao, turmaId: pendente.turmaId, estado, artefatoId: pendente.artefatoId, atividadeAplicadaId: pendente.atividadeAplicadaId },
      })
      const gravada = await entregas.porId(id)
      if (gravada === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      return gravada
    })
    // Decidida: o lote já não espera ninguém, e `discursivasDaEntrega` só conta `pendentes` na entrega pendente.
    return entregaResponseSchema.parse(paraATela(decidida, new Map()))
  }
}
