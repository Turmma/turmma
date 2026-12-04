import { and, asc, eq, inArray, sql } from 'drizzle-orm'
import { requireAnoEmCurso } from '../context/ano-em-curso.js'
import { requireEscolaId } from '../context/context-escola.js'
import type { Database, DatabaseTransaction } from '../db/database.js'
import { artefato } from '../db/schema/artefato.js'
import { atividadeAplicada } from '../db/schema/atividade-aplicada.js'
import { gabaritoCorrigido } from '../db/schema/gabarito-corrigido.js'
import { usuario } from '../db/schema/usuario.js'
import type { CorrecaoDatada, RegistroDoGabarito } from './gabarito.js'

/** Uma correção do gabarito com quem a fez e quando: o que a professora lê em "Gabarito corrigido: questão 2, de B para C (Ana, 01/12, 10h40)". `nome` é nulo se a pessoa foi eliminada: o registro fica, sem nome. */
export interface CorrecaoDoGabaritoComAutor extends CorrecaoDatada {
  /** O id do registro e o de quem o fez, que a contestação que nasce `aceita` grava (7.0): o autor continua no registro mesmo eliminado. Não vão a resposta nenhuma. */
  readonly id: string
  readonly corrigidoPor: string
  readonly nome: string | null
}

/**
 * As correções do gabarito que o encerramento, a lista da turma, a correção do lote que o professor lê e aprova, o diagnóstico do aluno e a contestação dele leem (correcao-e-atencao, 4.0, 5.0, 7.0 e 9.0; Tech Spec, seções 3, 4, 5.2 e 5.7). **Escola e ano são os do contexto, em toda consulta** (regra 10, item 3);
 * nenhuma confere quem pergunta: quem chama já achou a aplicação no alcance da pessoa (o `encerrar`, a lista, a correção do lote, o `meuDiagnostico`, a contestação) ou é a rotina do sistema, que corre sem pessoa. O gabarito efetivo é **por questão do artefato
 * original**: a versão adaptada lê o do `origem_id` dela. Só lê: quem grava `gabarito_corrigido` é a correção do gabarito (6.0). Nenhuma coluna daqui guarda dado de aluno.
 */
export class GabaritoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /**
   * As correções do gabarito do artefato da aplicação (o original, ou o da adaptada), da mais antiga para a mais nova. Aplicação de outra escola ou de outro ano não é achada: a lista vem vazia, e o
   * efetivo cai no gabarito do artefato. **Cada correção leva quem a fez e quando** (`nome` e `corrigidoEm`). O nome só vai para a tela da correção; o aluno lê a data como "corrigido em" e nunca o autor, que o `meuDiagnostico` e a contestação não copiam para a resposta; o encerramento e a aprovação usam a questão e a alternativa.
   * A tabela guarda uma linha por correção de questão, e o índice `gabarito_corrigido_questao_idx` (`escola_id, artefato_id, questao, id`) atende o filtro; o `EXPLAIN` do teste de integração mede só o histórico, que é a leitura do caminho quente.
   */
  async registrosDaAplicacao(atividadeAplicadaId: string): Promise<CorrecaoDoGabaritoComAutor[]> {
    return this.banco
      .select({ id: gabaritoCorrigido.id, questao: gabaritoCorrigido.questao, alternativa: gabaritoCorrigido.alternativa, corrigidoPor: gabaritoCorrigido.corrigidoPor, corrigidoEm: gabaritoCorrigido.corrigidoEm, nome: usuario.nome })
      .from(atividadeAplicada)
      .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
      .innerJoin(gabaritoCorrigido, and(eq(gabaritoCorrigido.escolaId, artefato.escolaId), eq(gabaritoCorrigido.anoLetivoId, artefato.anoLetivoId), eq(gabaritoCorrigido.artefatoId, sql`coalesce(${artefato.origemId}, ${artefato.id})`)))
      .leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
      .where(and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, atividadeAplicadaId)))
      .orderBy(asc(gabaritoCorrigido.id))
  }

  /**
   * As correções do gabarito de vários artefatos **originais** de uma vez, agrupadas pelo id do original, da mais antiga para a mais nova (a lista da turma, uma consulta por página). Id de outra
   * escola ou de outro ano não é achado.
   */
  async registrosDosOriginais(originalIds: readonly string[]): Promise<Map<string, RegistroDoGabarito[]>> {
    const porOriginal = new Map<string, RegistroDoGabarito[]>()
    if (originalIds.length === 0) return porOriginal
    const linhas = await this.banco
      .select({ artefatoId: gabaritoCorrigido.artefatoId, questao: gabaritoCorrigido.questao, alternativa: gabaritoCorrigido.alternativa })
      .from(gabaritoCorrigido)
      .where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), inArray(gabaritoCorrigido.artefatoId, [...originalIds])))
      .orderBy(asc(gabaritoCorrigido.id))
    for (const { artefatoId, ...registro } of linhas) porOriginal.set(artefatoId, [...(porOriginal.get(artefatoId) ?? []), registro])
    return porOriginal
  }
}
