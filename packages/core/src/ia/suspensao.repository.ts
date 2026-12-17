import { requireEscolaId } from '../context/context-escola.js'
import type { Database, DatabaseTransaction } from '../db/database.js'
import { suspensaoDeFuncao } from '../db/schema/suspensao-de-funcao.js'
import { suspensaoPelaTurmma } from '../db/schema/suspensao-pela-turmma.js'
import { porFuncaoEData, type SuspensaoDeFuncao, type SuspensaoVigente } from './suspensao.js'
import type { ChaveDeFuncao, MotivoDaTurmma, MotivoDeSuspensao } from '@educa/shared'
import { and, eq, isNull, or, sql } from 'drizzle-orm'
import { unionAll } from 'drizzle-orm/pg-core'

/**
 * A porta `SuspensaoDeFuncao` sobre as duas tabelas de suspensão (D60; agentes, F11): "esta função está suspensa nesta escola agora?" é sim se há
 * **qualquer** suspensão vigente dela, da coordenação (`suspensao_de_funcao`) ou da Turmma (`suspensao_pela_turmma`, na escola ou em todas), lidas
 * **numa consulta** só (`union all`). Vigente é a que não foi retomada, e uma origem não retoma a outra (RF10). A escola é a do contexto de quem
 * executa (`requireEscolaId()`, lida a cada chamada): a porta não a recebe por argumento, e sem escola no contexto lança antes de ler.
 *
 * Só lê, e nunca devolve quem suspendeu (`suspensa_por` é o apelido do operador, e o id da coordenação não responde à pergunta). É o único leitor
 * da `suspensao_pela_turmma`, e a leitura dela é a única sem `escola_id = <contexto>` fixo: inclui também `escola_id is null`, a suspensão em todas
 * as escolas, e a escola criada depois dela já nasce suspensa (RF9); `apps/api/test/architecture.test.ts` o confere.
 *
 * Suspender **recusa execução nova** e não apaga o que a função já produziu: a entrega pendente de uma função suspensa continua podendo ser aprovada ou
 * rejeitada pelo professor, porque quem decide é a pessoa, com a exceção do lote de `correcao_de_objetiva`, que enquanto isso só se rejeita (`aprovarLote` recusa a aprovação com a função
 * suspensa; AIA da correção, 1.7); a entrega de adaptação de uma função suspensa passa a só se rejeitar **a partir da 6.0** (AIA da adaptação, 1.7 e 1.9), e até lá
 * nenhum código recusa a aprovação dela.
 */
export class SuspensaoRepository implements SuspensaoDeFuncao {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  async estaSuspensa(funcao: ChaveDeFuncao): Promise<boolean> {
    const vigentes = await this.vigentesDaEscola(requireEscolaId(), funcao)
    return vigentes.length > 0
  }

  async vigentes(): Promise<readonly SuspensaoVigente[]> {
    return this.vigentesDaEscola(requireEscolaId())
  }

  private async vigentesDaEscola(escolaId: string, funcao?: ChaveDeFuncao): Promise<readonly SuspensaoVigente[]> {
    const daCoordenacao = this.banco
      .select({
        origem: sql<string>`'coordenacao'`.as('origem'),
        funcao: sql<ChaveDeFuncao>`${suspensaoDeFuncao.funcao}`.as('funcao'),
        suspensaEm: sql<Date>`${suspensaoDeFuncao.suspensaEm}`.as('suspensa_em'),
        motivo: sql<string | null>`${suspensaoDeFuncao.motivo}`.as('motivo'),
        emTodas: sql<boolean>`false`.as('em_todas'),
      })
      .from(suspensaoDeFuncao)
      .where(and(eq(suspensaoDeFuncao.escolaId, escolaId), isNull(suspensaoDeFuncao.retomadaEm), funcao === undefined ? undefined : eq(suspensaoDeFuncao.funcao, funcao)))
    const daTurmma = this.banco
      .select({
        origem: sql<string>`'turmma'`.as('origem'),
        funcao: sql<ChaveDeFuncao>`${suspensaoPelaTurmma.funcao}`.as('funcao'),
        suspensaEm: sql<Date>`${suspensaoPelaTurmma.suspensaEm}`.as('suspensa_em'),
        motivo: sql<string | null>`${suspensaoPelaTurmma.motivo}`.as('motivo'),
        emTodas: sql<boolean>`${suspensaoPelaTurmma.escolaId} is null`.as('em_todas'),
      })
      .from(suspensaoPelaTurmma)
      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm), funcao === undefined ? undefined : eq(suspensaoPelaTurmma.funcao, funcao)))
    const linhas = await unionAll(daCoordenacao, daTurmma)
    return linhas
      .map((linha): SuspensaoVigente => {
        const suspensaEm = new Date(linha.suspensaEm)
        return linha.origem === 'turmma'
          ? { origem: 'turmma', funcao: linha.funcao, suspensaEm, motivo: linha.motivo as MotivoDaTurmma, emTodas: linha.emTodas }
          : { origem: 'coordenacao', funcao: linha.funcao, suspensaEm, motivo: linha.motivo as MotivoDeSuspensao | null }
      })
      .sort(porFuncaoEData)
  }
}
