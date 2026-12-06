import { AuditoriaRecorder } from '../auditoria/auditoria-recorder.js'
import type { DatabaseTransaction } from '../db/database.js'
import { CorrecaoDeObjetivaRepository } from './correcao-de-objetiva.repository.js'

const registro = new AuditoriaRecorder()

/**
 * O descarte das versões pendentes da correção das discursivas, quando o professor **rejeita o lote substituto** (discursiva-e-redacao, 9.0; RF16; Tech Spec §5.6): o aluno segue na versão aprovada, e nada do que o professor rejeitou chega a ele.
 * Cada versão apagada grava `correcao_discursiva.descartada`, por alvo (o aluno, o número e a versão), sem nível, devolutiva nem texto (regra 20, itens 9 e 10; regra 70, item 6). Devolve quantas apagou.
 *
 * **Só se chama com a aplicação travada em `for key share` e o lote rejeitado em `for update`** (`CorrecaoRepository.lockLote`), antes de gravar a decisão: apagar antes de travar o lote deixa a aprovação em curso, que já tem o lote, esperando
 * a linha que o `delete` segura, e o `delete` esperando o lote (`40P01`). É a ordem que o `EntregaService.decidir` segue. Nenhuma IA chega aqui: a função só apaga o que o professor escreveu e registra o ato (D55).
 */
export async function descartarDiscursivasPendentes(tx: DatabaseTransaction, atividadeAplicadaId: string, entregaId: string): Promise<number> {
  const apagadas = await new CorrecaoDeObjetivaRepository(tx).deleteDiscursivasPendentes(atividadeAplicadaId)
  for (const { alunoId, numero, versao } of apagadas) {
    await registro.save(tx, 'correcao_discursiva.descartada', { entidadeId: atividadeAplicadaId, depois: { alunoId, numero, versao, entregaId } })
  }
  return apagadas.length
}
