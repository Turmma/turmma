import { requireAnoEmCurso, type DatabaseTransaction } from '@educa/core'
import type { ConteudoDaMensagemDoAgente } from '@educa/shared'
import { ConversaRepository } from './conversa.repository.js'

export type ArtefatoGerado = Omit<Extract<ConteudoDaMensagemDoAgente, { tipo: 'artefato_gerado' }>, 'tipo'>

/**
 * Na transação que conclui a geração do cartão: a linha do que ele gerou entra na conversa em que nasceu (F7; RF2). O cartão
 * fora de conversa não grava linha nenhuma. A linha só entra se a conversa ainda é do professor, não foi apagada e é do ano
 * da execução (o do contexto do worker). Senão fica **só o artefato, sem erro**: ele já está em Criados. A linha da conversa
 * fica presa até o fim da transação (`no key update`, porque a gravação muda a `atualizada_em` dela): quem apaga espera.
 */
export async function anotarNaConversa(tx: DatabaseTransaction, conversaId: string | undefined, execucaoId: string, gerado: ArtefatoGerado): Promise<void> {
  if (conversaId === undefined) return
  const conversas = new ConversaRepository(tx)
  const conversa = await conversas.propria(conversaId, { trava: 'no key update' })
  if (conversa?.anoLetivoId !== requireAnoEmCurso()) return
  await conversas.saveDoAgente(conversaId, execucaoId, { tipo: 'artefato_gerado', ...gerado })
}
