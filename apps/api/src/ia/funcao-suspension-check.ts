import { DomainException, exigirFuncaoAtiva, type SuspensaoDeFuncao } from '@educa/core'
import { ErrorCode, type ChaveDeFuncao } from '@educa/shared'

/**
 * A conferência da suspensão para quem roda uma função **sem modelo** (a correção de objetiva é uma conta, e é função
 * suspensível como as outras; D60). Com modelo não precisa: o `ExecucaoScheduler` e o `LLMProvider` já conferem.
 *
 * A escola é a do contexto, lida pela porta da suspensão. Suspensa, lança `FUNCAO_SUSPENSA` (409). Suspender recusa
 * execução nova e não desfaz o que a função já produziu: decidir uma entrega pendente não passa por aqui (a aprovação do
 * lote de correção confere a suspensão na própria transação, em `CorrecaoService.aprovarLote`).
 */
export class FuncaoSuspensionCheck {
  constructor(private readonly suspensao: SuspensaoDeFuncao) {}

  exigirAtiva(funcao: ChaveDeFuncao): Promise<void> {
    return exigirFuncaoAtiva(this.suspensao, funcao)
  }

  /** Para quem segue sem a função em vez de recusar o pedido (o encerrar e a correção do gabarito, que gravam o resto): suspensa, `true`. Falha da consulta não vira "ativa": sobe como erro. */
  async estaSuspensa(funcao: ChaveDeFuncao): Promise<boolean> {
    try {
      await this.exigirAtiva(funcao)
      return false
    } catch (erro) {
      if (erro instanceof DomainException && erro.codigo === ErrorCode.FUNCAO_SUSPENSA) return true
      throw erro
    }
  }
}
