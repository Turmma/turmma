import { sql } from 'drizzle-orm'
import { currentContext } from '../context/context.js'
import { auditoria } from '../db/schema/auditoria.js'
import { AuditoriaRejectedError } from './auditoria-rejected.error.js'
import type { DatabaseExecutor } from './auditoria.repository.js'

/** O que o registro já conferiu e manda gravar. Escola e requisição vêm do contexto, aqui dentro. */
export interface AuditoriaInsertRow {
  acao: string
  entidade: string
  entidadeId: string
  autorUsuarioId: string | null
  autorOperador: string | null
  antes: Record<string, unknown> | null
  depois: Record<string, unknown> | null
  finalidade: string | null
}

/**
 * O único `insert` em `auditoria` do sistema, e ele não confere nada: quem confere é o
 * `AuditoriaRecorder`, o único que importa este módulo. Fica fora do `index.ts` do pacote de propósito,
 * e um teste varre o código atrás de outra escrita na tabela.
 *
 * Grava na escola do contexto, com o `requisicaoId` dele. Sem escola no contexto, a linha sai com escola
 * nula, e o check `auditoria_escola_ou_operacao_global` só a aceita para a rede criada e para o suboperador cadastrado ou
 * encerrado, sempre pelo operador.
 */
export async function insertAuditoria(executor: DatabaseExecutor, linha: AuditoriaInsertRow): Promise<void> {
  const contexto = currentContext()
  if (contexto === undefined) throw new AuditoriaRejectedError('sem_contexto')
  await executor.insert(auditoria).values({ ...linha, escolaId: contexto.escolaId ?? null, requisicaoId: contexto.requisicaoId })
}

/**
 * Uma linha de auditoria **por escola existente**, numa instrução só (`insert … select` sobre `escola`), na transação de quem chama (agentes, 4.0; Tech Spec, seção 5, "Suspensão", itens 1 e 2). Só a suspensão e a
 * retomada pela Turmma "em todas as escolas" a usam: sempre com `autor_operador` (não há pessoa da escola no ato) e sem finalidade, o que o `AuditoriaRecorder` confere antes de chamar. O `entidadeId` é o mesmo em todas as
 * linhas (a suspensão global), e a requisição é a da global. As escolas criadas depois da instrução não têm linha: a global é o registro delas (o dossiê da F12 a filtra pela `entidade`). Quem confere ação, `antes`, `depois` e
 * autor é o `AuditoriaRecorder`, o único que importa este módulo. `antes` e `depois` são objetos ou nulos, e o driver os serializa como JSON.
 */
export async function insertAuditoriaEmCadaEscola(executor: DatabaseExecutor, linha: AuditoriaInsertRow, requisicaoId: string): Promise<void> {
  await executor.execute(sql`
    insert into auditoria (escola_id, autor_operador, acao, entidade, entidade_id, antes, depois, requisicao_id)
    select e.id, ${linha.autorOperador}::text, ${linha.acao}::text, ${linha.entidade}::text, ${linha.entidadeId}::uuid,
           ${linha.antes}::jsonb, ${linha.depois}::jsonb, ${requisicaoId}::uuid
      from escola e`)
}
