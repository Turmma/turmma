import { currentContext, DomainException } from '@educa/core'
import { ErrorCode } from '@educa/shared'
import type { ConversaPropria, ConversaRepository } from './conversa.repository.js'

/**
 * A conversa que o pedido indica, se dá para continuá-la: é a conferência do envio e a do cartão que gera (F7; RF2, RF4,
 * RF5). Dono e apagada antes do ano: a conversa alheia, de qualquer ano, responde como a que não existe (regra 10, item 6).
 * Sem ano em curso, nenhuma conversa é do ano em curso.
 */
export async function exigirDoAnoEmCurso(conversas: ConversaRepository, conversaId: string, opcoes?: { trava: 'update' }): Promise<ConversaPropria> {
  const conversa = await conversas.propria(conversaId, opcoes)
  if (conversa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
  if (conversa.anoLetivoId !== currentContext()?.anoLetivoId) throw new DomainException(ErrorCode.CONVERSA_DE_ANO_ENCERRADO)
  return conversa
}
