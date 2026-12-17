import { FORMATO_OPERADOR } from '@educa/shared'
import { z } from 'zod'
import { currentContext } from '../context/context.js'
import { ACOES_DE_AUDITORIA, type AcaoDeAuditoria, type DefinicaoDeAcao, type EstadosDaAcao } from './acoes.js'
import { AuditoriaRejectedError } from './auditoria-rejected.error.js'
import type { DatabaseExecutor } from './auditoria.repository.js'
import { insertAuditoria, insertAuditoriaEmCadaEscola, type AuditoriaInsertRow } from './auditoria-insert.repository.js'

export type DadosDaAuditoria<Acao extends AcaoDeAuditoria> = EstadosDaAcao<Acao> & {
  entidadeId: string
  /** Quem da nossa equipe rodou o comando. Só é aceito sem usuário no contexto. */
  autorOperador?: string
}

const entidadeIdSchema = z.uuid()

/**
 * As entidades que o operador audita sem escola no contexto (F3, 8.0): a rede, que ainda não tem escola, o suboperador,
 * que pode atender toda escola, e o job de rotina do sistema (`sistema.*`), que não é de escola nenhuma e que a operação
 * reprocessa ou descarta (ingestao-do-material, 5.0), e a suspensão de função pela Turmma, que na abrangência "todas as escolas" não é de escola nenhuma (agentes, 1.0). A lista é a do check `auditoria_escola_ou_operacao_global`; qualquer
 * outra ação sem escola é recusada aqui, antes de chegar ao banco.
 */
export const ENTIDADES_DE_AUDITORIA_SEM_ESCOLA: readonly string[] = ['rede', 'suboperador', 'job', 'suspensao_pela_turmma']

/**
 * As ações que valem para **todas as escolas** (agentes, 4.0): a suspensão e a retomada de uma função pela Turmma. Só elas ganham uma linha em cada escola (`saveEmTodasAsEscolas`); outra ação de entidade
 * sem escola (a rede criada, o suboperador, o job) é de uma entidade só, e copiá-la em cada escola poria na auditoria de todas o ato de uma (regra 20, item 10).
 */
export const ACOES_EM_TODAS_AS_ESCOLAS = ['funcao.suspensa_pela_turmma', 'funcao.retomada_pela_turmma'] as const satisfies readonly AcaoDeAuditoria[]
export type AcaoEmTodasAsEscolas = (typeof ACOES_EM_TODAS_AS_ESCOLAS)[number]

/** O valor conferido contra o schema da ação; ação sem schema para a parte não aceita valor nenhum. */
function conferido<Valor>(esquema: z.ZodType<Valor> | null, valor: unknown): Valor | null {
  if (esquema === null) {
    if (valor !== undefined) throw new AuditoriaRejectedError('dados_fora_do_schema')
    return null
  }
  const resultado = esquema.safeParse(valor)
  if (!resultado.success) throw new AuditoriaRejectedError('dados_fora_do_schema')
  return resultado.data
}

/**
 * A única porta de escrita da auditoria (regra 20, item 10). Grava na transação de quem chamou, para a
 * ação e o registro dela existirem juntos ou nenhum dos dois. Sem estado: a API o recebe por injeção, e o
 * comando do operador cria o seu.
 */
export class AuditoriaRecorder {
  /**
   * Confere a ação, a lista fechada de `antes`, `depois` e `finalidade`, o autor e a escola, e grava. A
   * escola e o usuário vêm do contexto, nunca do argumento (regra 10, item 3).
   */
  async save<Acao extends AcaoDeAuditoria>(executor: DatabaseExecutor, acao: Acao, dados: DadosDaAuditoria<Acao>): Promise<void> {
    await insertAuditoria(executor, this.#conferida(acao, dados).linha)
  }

  /**
   * A ação que vale para **todas as escolas** (agentes, 4.0; só as de `ACOES_EM_TODAS_AS_ESCOLAS`): grava a linha global, sem escola (só de entidade de `ENTIDADES_DE_AUDITORIA_SEM_ESCOLA`, sempre com `autorOperador`, o que a conferência de `#conferida` já exige
   * quando o contexto não tem escola) e **uma linha por escola existente**, tudo na transação de quem chamou, com o mesmo `entidadeId`. A escola criada depois não ganha linha: a global é o registro dela. Contexto com escola é erro de programação
   * (`sem_escola`): a linha global sairia na escola do contexto, e a lista seria a de todas.
   */
  async saveEmTodasAsEscolas<Acao extends AcaoEmTodasAsEscolas>(executor: DatabaseExecutor, acao: Acao, dados: DadosDaAuditoria<Acao>): Promise<void> {
    // O tipo já recusa outra ação; a lista fechada recusa também a que chegar por um molde frouxo.
    if (!ACOES_EM_TODAS_AS_ESCOLAS.includes(acao)) throw new AuditoriaRejectedError('acao_desconhecida')
    const { linha, contexto } = this.#conferida(acao, dados)
    if (contexto.escolaId !== undefined) throw new AuditoriaRejectedError('sem_escola')
    await insertAuditoria(executor, linha)
    await insertAuditoriaEmCadaEscola(executor, linha, contexto.requisicaoId)
  }

  #conferida<Acao extends AcaoDeAuditoria>(acao: Acao, dados: DadosDaAuditoria<Acao>): { linha: AuditoriaInsertRow; contexto: NonNullable<ReturnType<typeof currentContext>> } {
    const contexto = currentContext()
    if (contexto === undefined) throw new AuditoriaRejectedError('sem_contexto')
    const definicao: DefinicaoDeAcao | undefined = Object.hasOwn(ACOES_DE_AUDITORIA, acao) ? ACOES_DE_AUDITORIA[acao] : undefined
    if (definicao === undefined) throw new AuditoriaRejectedError('acao_desconhecida')

    const antes = conferido(definicao.antes, dados.antes)
    const depois = conferido(definicao.depois, dados.depois)
    // Ação que aceita finalidade exige uma; a que não aceita recusa qualquer valor.
    const finalidade = conferido(definicao.finalidade, dados.finalidade)
    if (!entidadeIdSchema.safeParse(dados.entidadeId).success) throw new AuditoriaRejectedError('dados_fora_do_schema')

    const { usuarioId } = contexto
    if (usuarioId !== undefined && dados.autorOperador !== undefined) throw new AuditoriaRejectedError('operador_com_usuario')
    if (usuarioId === undefined && (dados.autorOperador === undefined || !FORMATO_OPERADOR.test(dados.autorOperador))) {
      throw new AuditoriaRejectedError('sem_autor')
    }
    const autorOperador = usuarioId === undefined ? (dados.autorOperador ?? null) : null
    if (contexto.escolaId === undefined && !(ENTIDADES_DE_AUDITORIA_SEM_ESCOLA.includes(definicao.entidade) && autorOperador !== null)) throw new AuditoriaRejectedError('sem_escola')

    return {
      contexto,
      linha: {
        acao,
        entidade: definicao.entidade,
        entidadeId: dados.entidadeId,
        autorUsuarioId: usuarioId ?? null,
        autorOperador,
        antes,
        depois,
        finalidade: typeof finalidade === 'string' ? finalidade : null,
      },
    }
  }
}
