import { currentContext, DomainException, runInContext } from '@educa/core'
import { ErrorCode } from '@educa/shared'
import { randomUUID } from 'node:crypto'
import { type AuthorCheck } from '../sessao/index.js'
import { OperadorRepository } from './operador/operador.repository.js'

/**
 * O autor das escritas do painel: o operador da sessão, conferido dentro da transação da escrita (Tech Spec da A0b,
 * seção 7c, "Autor ativo"). Desativado entre a guarda e aqui, ou enquanto a escrita esperava a linha dele: a sessão
 * acabou de terminar, e nada é gravado. O corpo do pedido nunca chega aqui. Do painel (A0b) e das funções (agentes, 3.0).
 */
export function autorDaSessao(operadorId: string): AuthorCheck {
  return async (tx) => {
    const apelido = await OperadorRepository.autorAtivoNaTransacao(tx, { operadorId })
    if (apelido === undefined) throw new DomainException(ErrorCode.SESSAO_ENCERRADA)
    return apelido
  }
}

/**
 * Roda `logar` com a escola no contexto, **mantendo** os ids da requisição, inclusive o do operador (`operadorId`): a linha de log leva só ids (regra 20, item 9), e é pelo `operadorId` que a nossa equipe liga a linha ao ato.
 * Já `noContextoDaEscola`, abaixo, **não** o mantém, de propósito: ele é o contexto de leitura e de escrita no banco, em que o operador não entra.
 */
export function naEscola(escolaId: string, logar: () => void): void {
  runInContext({ ...(currentContext() ?? { requisicaoId: randomUUID() }), escolaId }, logar)
}

/**
 * Roda `trabalho` no contexto **da escola do caminho** (agentes, 3.0): a requisição é a da chamada, e a escola é a do `:id`, nunca a de um token (o operador não tem). O contexto **não leva o operador** (ao contrário de `naEscola`, que o mantém para o log): o que
 * escreve na auditoria da escola assina por `autorOperador`, e a porta de leitura da suspensão lê pelo contexto, sem saber quem pediu. O `requisicaoId` é o da chamada, o mesmo do log.
 */
export function noContextoDaEscola<T>(escolaId: string, trabalho: () => T): T {
  return runInContext({ requisicaoId: currentContext()?.requisicaoId ?? randomUUID(), escolaId }, trabalho)
}
