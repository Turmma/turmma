import { DomainException, enunciadoPedeJuizo, type Database } from '@educa/core'
import { ErrorCode, type FerramentaGeradora, type ParametrosDeFerramenta, type GerarComFerramentaRequest, type GerarRubricaRequest, type ParametrosDaRubrica, type ExecucaoAceitaResponse } from '@educa/shared'
import type { IaRequestRateLimit } from '../assistente/ai-request-rate-limit.js'
import { exigirDoAnoEmCurso } from '../assistente/conversa-do-ano.js'
import { ConversaRepository } from '../assistente/conversa.repository.js'
import { TurmaDoProfessorRepository } from '../assistente/turma-do-professor.repository.js'
import { ExecucaoDaSessaoRepository } from '../ia/execucao.repository.js'
import type { ExecucaoScheduler } from '../ia/execucao.scheduler.js'
import type { TrechoSearch } from '../material/trecho-search.js'

const TAREFA_DA_FERRAMENTA = { atividade_objetiva: 'gerar_atividade_objetiva', plano_de_aula: 'gerar_plano_de_aula' } as const

/**
 * Gerar com uma ferramenta (MVP, A2; D18, D74): **um caso de uso só**, o mesmo para o formulário de Ferramentas e para
 * o cartão que a conversa abre depois de o professor aceitar a proposta do Assistente. Não existe segundo caminho de
 * geração: o chat não gera, só pergunta.
 *
 * - O cartão que está numa conversa manda o `conversaId` (F7; RF2): a conversa é conferida **antes da turma e do material**,
 *   como no envio, e o pedido recusado não cria execução. O id vai na entrada da execução, fora dos parâmetros.
 * - O professor pede para **turma e disciplina em que tem vínculo confirmado**; as de outra pessoa respondem como
 *   inexistentes. O vínculo é conferido no `POST` e de novo quando a execução roda.
 * - O que roda depois do `202` é o comando da tarefa (`ferramentas.command.ts`): relê os parâmetros gravados com a execução,
 *   busca os trechos do material (sem trecho, `MATERIAL_INSUFICIENTE`) e grava o artefato, com toda citação apontando para
 *   um trecho entregue à tarefa.
 * - O que se guarda em `execucao_agente.entrada` são os parâmetros da ferramenta. O artefato é rascunho do professor
 *   (autonomia 1): não vai a aluno nenhum por aqui, e por isso não nasce com entrega.
 */
export class FerramentasService {
  constructor(
    private readonly banco: Database,
    private readonly agendador: ExecucaoScheduler,
    private readonly limite: IaRequestRateLimit,
    private readonly trechos: TrechoSearch,
  ) {}

  async generate(ferramenta: FerramentaGeradora, pedido: GerarComFerramentaRequest): Promise<ExecucaoAceitaResponse> {
    await this.limite.count()
    const { chaveEnvio, conversaId, ...resto } = pedido
    const naConversa = await this.#conversaDoCartao(conversaId)
    const parametros: ParametrosDeFerramenta = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
    const daTurma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(parametros.turmaId, parametros.disciplinaId)
    if (daTurma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const tarefa = TAREFA_DA_FERRAMENTA[ferramenta]
    // O reenvio da chave que esta pessoa já teve aceita devolve a mesma execução, mesmo que o material tenha saído do alcance depois do `202`: o pedido existe, e quem decide o que ele vira é a execução.
    const reenvio = (await new ExecucaoDaSessaoRepository(this.banco).daChave(chaveEnvio))?.tarefa === tarefa
    // Antes do `202`: sem material da série (o único venceu, ou ainda está `processando`), não há execução, consumo nem chamada ao modelo (RF8).
    if (!reenvio && !(await this.trechos.existeMaterialDaSerie({ serieId: daTurma.serieId, disciplinaId: parametros.disciplinaId }))) throw new DomainException(ErrorCode.SEM_MATERIAL_DA_SERIE)

    return this.agendador.agendar({ comando: tarefa, chaveEnvio, entradaDaExecucao: { tarefa, parametros, ...naConversa } })
  }

  /**
   * O cartão Rubrica (assistente-e-papel-na-discursiva; RF2, Tech Spec §5 e §7b). O vínculo vem antes da regra de entrada, que só lê o `enunciado`: o recusado não cria execução nem vai para log. A suspensão e a
   * chave repetida são do agendador. Não pede material: a rubrica sai do que o professor preencheu, e o material da escola só a situa.
   */
  async generateRubrica(pedido: GerarRubricaRequest): Promise<ExecucaoAceitaResponse> {
    await this.limite.count()
    const { chaveEnvio, conversaId, ...resto } = pedido
    const naConversa = await this.#conversaDoCartao(conversaId)
    const parametros: ParametrosDaRubrica = { ...resto, turmaId: resto.turmaId.toLowerCase(), disciplinaId: resto.disciplinaId.toLowerCase() }
    const daTurma = await new TurmaDoProfessorRepository(this.banco).turmaComDisciplina(parametros.turmaId, parametros.disciplinaId)
    if (daTurma === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    if (enunciadoPedeJuizo(parametros.enunciado)) throw new DomainException(ErrorCode.JULGAMENTO_DE_TEXTO_DE_ALUNO)

    return this.agendador.agendar({ comando: 'gerar_rubrica', chaveEnvio, entradaDaExecucao: { tarefa: 'gerar_rubrica', parametros, ...naConversa } })
  }

  /** O que a entrada da execução guarda da conversa do cartão, depois de conferir que ela é do professor, não foi apagada e é do ano em curso. Sem conversa, nada. */
  async #conversaDoCartao(conversaId: string | undefined): Promise<{ conversaId?: string }> {
    if (conversaId === undefined) return {}
    const indicada = conversaId.toLowerCase()
    await exigirDoAnoEmCurso(new ConversaRepository(this.banco), indicada)
    return { conversaId: indicada }
  }
}
