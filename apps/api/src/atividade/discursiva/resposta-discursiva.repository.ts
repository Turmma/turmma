import { requestSessao, requireAnoEmCurso, requireEscolaId, respostaDiscursiva, type Database, type DatabaseTransaction } from '@educa/core'
import { InvariantException } from '@educa/shared'
import { and, eq, sql } from 'drizzle-orm'

/**
 * O texto que o aluno da sessão escreve na discursiva ou na redação (discursiva-e-redacao, 5.0; Tech Spec §5.3 e §6). Escola e ano vêm do token, e o aluno é o da sessão, nunca de argumento: nada daqui escreve nem lê o
 * texto de outro. **Este repository não confere a turma:** quem chama já achou a atividade no alcance do aluno e travou a tentativa dele (`MinhaAtividadeRepository.lockParaEscrever` e `tentativaTravada`).
 */
export class RespostaDiscursivaRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /**
   * Grava o texto, **idempotente** e **só o mais novo** (regra 80, itens 6 e 7): uma linha por aluno e questão, e o de `sequencia` menor ou igual à gravada não troca nada. Quem decide é o banco, na própria instrução.
   * Devolve a `sequencia` que ficou gravada: maior que a pedida quando outra aba escreveu depois.
   */
  async save(atividadeAplicadaId: string, numero: number, texto: string, sequencia: number): Promise<number> {
    const [gravada] = await this.banco
      .insert(respostaDiscursiva)
      .values({ escolaId: requireEscolaId(), anoLetivoId: requireAnoEmCurso(), atividadeAplicadaId, alunoId: requestSessao().usuarioId, numero, texto, sequencia })
      .onConflictDoUpdate({
        target: [respostaDiscursiva.escolaId, respostaDiscursiva.anoLetivoId, respostaDiscursiva.atividadeAplicadaId, respostaDiscursiva.alunoId, respostaDiscursiva.numero],
        set: { texto: sql`excluded.texto`, sequencia: sql`excluded.sequencia`, respondidaEm: sql`now()` },
        setWhere: sql`excluded.sequencia > ${respostaDiscursiva.sequencia}`,
      })
      .returning({ sequencia: respostaDiscursiva.sequencia })
    // Perdeu para uma `sequencia` maior ou igual: o `returning` não devolve a linha que o `where` recusou, e a que ficou é lida em seguida.
    const ficou = gravada?.sequencia ?? (await this.sequenciaGravada(atividadeAplicadaId, numero))
    if (ficou === undefined) throw new InvariantException('texto da discursiva não gravado')
    return ficou
  }

  /** @internal A consulta da `sequencia` gravada, ainda sem rodar. **Pública só para o `EXPLAIN` de `resposta-discursiva.int.test.ts`**, que lê o SQL montado. */
  consultaDaSequenciaGravada(atividadeAplicadaId: string, numero: number) {
    return this.banco
      .select({ sequencia: respostaDiscursiva.sequencia })
      .from(respostaDiscursiva)
      .where(
        and(
          eq(respostaDiscursiva.escolaId, requireEscolaId()),
          eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()),
          eq(respostaDiscursiva.atividadeAplicadaId, atividadeAplicadaId),
          eq(respostaDiscursiva.alunoId, requestSessao().usuarioId),
          eq(respostaDiscursiva.numero, numero),
        ),
      )
  }

  /** A `sequencia` do texto que o aluno da sessão tem gravado nesta questão, se tem algum. */
  async sequenciaGravada(atividadeAplicadaId: string, numero: number): Promise<number | undefined> {
    const [linha] = await this.consultaDaSequenciaGravada(atividadeAplicadaId, numero)
    return linha?.sequencia
  }
}
