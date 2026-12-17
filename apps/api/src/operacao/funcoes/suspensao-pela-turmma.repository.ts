import { suspensaoPelaTurmma, Unscoped, type DatabaseExecutor } from '@educa/core'
import type { ChaveDeFuncao, MotivoDaTurmma } from '@educa/shared'
import { and, eq, isNull, or, sql } from 'drizzle-orm'

/** A suspensão da Turmma vigente que vale para uma escola, como a Operação a lê: com o apelido de quem suspendeu, que a escola nunca lê. */
export interface VigenteDaTurmma {
  readonly funcao: ChaveDeFuncao
  readonly motivo: MotivoDaTurmma
  readonly suspensaPor: string
  readonly suspensaEm: Date
  /** Verdadeiro na linha de `escola_id` nulo, a que vale para todas as escolas. */
  readonly emTodas: boolean
}

/** A linha que o `retomar` fechou: o que a auditoria da retomada guarda. */
export interface RetomadaDaTurmma {
  readonly id: string
  readonly suspensaEm: Date
  readonly retomadaEm: Date
}

/**
 * Quem **escreve** a `suspensao_pela_turmma` (agentes, tarefa 3.0; Tech Spec, seções 3, 5 e 6; D60, D76): a Operação suspende e retoma uma função numa escola. É o único escritor da tabela, e escreve só nela;
 * quem a lê para **executar** é o `SuspensaoRepository`, pela porta, que nunca devolve o apelido (`apps/api/test/architecture.test.ts`). Chamado só pelo `FuncoesDaOperacaoService`, dentro da transação em que o autor
 * foi conferido e a auditoria vai junto.
 *
 * Cada método é `@Unscoped` com a justificativa do painel (regra 10, item 9): a escola vem do **caminho**, como no `PainelRepository`, e a leitura inclui a linha de `escola_id` nulo ("em todas", exceção da regra 10,
 * item 1, em `docs/modelo-de-dados.md`). Quem decide "suspender duas vezes" é o índice parcial único `(funcao, escola_id)`, e quem decide "retomar duas vezes" é o `returning` do `update` com `retomada_em is null`
 * (regra 80, item 7): nenhum dos dois é "verifica e depois grava".
 */
export class SuspensaoPelaTurmmaRepository {
  constructor(private readonly banco: DatabaseExecutor) {}

  /**
   * Grava a suspensão da função **nesta escola**, com o apelido de quem suspendeu e a hora do banco, e devolve o id. `undefined` é a função que já estava suspensa pela Turmma nesta escola: o índice único parcial
   * decide, o segundo pedido espera o primeiro terminar e não cria segunda linha. A escola que não existe quebra na chave estrangeira (`23503`), e o serviço a traduz.
   */
  @Unscoped('painel do operador: a Turmma suspende a função na escola do caminho, acima do contexto de escola; grava só a função, o motivo de lista fechada e o apelido de quem suspendeu')
  async suspender(dados: { readonly escolaId: string; readonly funcao: ChaveDeFuncao; readonly motivo: MotivoDaTurmma; readonly suspensaPor: string }): Promise<string | undefined> {
    const [criada] = await this.banco
      .insert(suspensaoPelaTurmma)
      .values({ escolaId: dados.escolaId, funcao: dados.funcao, motivo: dados.motivo, suspensaPor: dados.suspensaPor })
      .onConflictDoNothing({ target: [suspensaoPelaTurmma.funcao, suspensaoPelaTurmma.escolaId], where: sql`retomada_em is null` })
      .returning({ id: suspensaoPelaTurmma.id })
    return criada?.id
  }

  /**
   * Fecha a suspensão da função **desta escola**, numa instrução só, com o apelido de quem retomou. `undefined` é a função que a Turmma não suspendeu nesta escola: nada foi gravado, e a linha "em todas" e a da coordenação
   * não são alcançadas (o `escola_id = ` do `where` não casa com nulo). A retomada nunca fica antes da suspensão (`greatest`): o relógio de uma transação que começou antes de a suspensão confirmar não viola o check
   * `suspensao_pela_turmma_retomada_depois`.
   */
  @Unscoped('painel do operador: a Turmma retoma a função na escola do caminho, acima do contexto de escola; fecha só a linha vigente desta escola e devolve só id e datas')
  async retomar(dados: { readonly escolaId: string; readonly funcao: ChaveDeFuncao; readonly retomadaPor: string }): Promise<RetomadaDaTurmma | undefined> {
    const [fechada] = await this.banco
      .update(suspensaoPelaTurmma)
      .set({ retomadaPor: dados.retomadaPor, retomadaEm: sql`greatest(now(), ${suspensaoPelaTurmma.suspensaEm})` })
      .where(and(eq(suspensaoPelaTurmma.escolaId, dados.escolaId), eq(suspensaoPelaTurmma.funcao, dados.funcao), isNull(suspensaoPelaTurmma.retomadaEm)))
      .returning({ id: suspensaoPelaTurmma.id, suspensaEm: suspensaoPelaTurmma.suspensaEm, retomadaEm: sql<Date>`${suspensaoPelaTurmma.retomadaEm}`.mapWith(suspensaoPelaTurmma.retomadaEm) })
    return fechada
  }

  /** As suspensões da Turmma vigentes que valem para a escola do caminho: a dela e a "em todas", cada função com no máximo uma de cada, com o apelido (só a Operação o lê). */
  @Unscoped('painel do operador: as suspensões da Turmma que valem para a escola do caminho (a dela e a em todas), com o apelido de quem suspendeu, que só a Operação lê')
  async vigentesDaEscola(escolaId: string): Promise<VigenteDaTurmma[]> {
    const linhas = await this.banco
      .select({
        funcao: suspensaoPelaTurmma.funcao,
        motivo: suspensaoPelaTurmma.motivo,
        suspensaPor: suspensaoPelaTurmma.suspensaPor,
        suspensaEm: suspensaoPelaTurmma.suspensaEm,
        escolaId: suspensaoPelaTurmma.escolaId,
      })
      .from(suspensaoPelaTurmma)
      .where(and(or(eq(suspensaoPelaTurmma.escolaId, escolaId), isNull(suspensaoPelaTurmma.escolaId)), isNull(suspensaoPelaTurmma.retomadaEm)))
    return linhas.map((linha) => ({ funcao: linha.funcao, motivo: linha.motivo, suspensaPor: linha.suspensaPor, suspensaEm: linha.suspensaEm, emTodas: linha.escolaId === null }))
  }
}
