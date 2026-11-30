import { requestSessao, requireAnoEmCurso, requireEscolaId, respostaAtividade, tentativaAtividade, type Database, type DatabaseTransaction } from '@educa/core'
import { InvariantException } from '@educa/shared'
import { and, asc, eq, sql } from 'drizzle-orm'
import type { RespostaGravada } from './marcas.js'

/** Como a resposta do papel entrou: a folha lida sem dúvida, a dúvida que o professor resolveu na tela, ou o lançamento à mão (6.0). */
export type OrigemDaResposta = 'leitura' | 'conferida' | 'manual'

/** Uma resposta pronta para gravar: a questão e a alternativa **originais**, a anulada e a origem. O autor é o da sessão, nunca o do argumento. */
export interface RespostaParaGravar {
  readonly questao: number
  readonly alternativa: number | null
  readonly anulada: boolean
  readonly origem: OrigemDaResposta
}

/**
 * As respostas e a tentativa da prova no papel (prova-no-papel, 5.0; Tech Spec §3, §5 passo 5 e §7c): a leitura da folha e, na 6.0, o lançamento à mão gravam por aqui. **Escola e ano vêm do contexto, nunca do argumento** (regra 10, item 3), e
 * **quem chama já conferiu o alcance**: a aplicação (`FolhasRepository.aplicacaoTravada`, `for share`) e a folha ativa do aluno (`folhaDoCodigoTravada`, `for update`) antes de qualquer escrita daqui, que é a ordem de travas da §7c. É a trava da
 * folha que serializa quem escreve as respostas do mesmo aluno: o `PUT` do aluno não existe no papel (as rotas dele ficam mudas, §7b), e o gatilho do banco barra a resposta sem origem.
 *
 * `registrada_por` é o professor da sessão (`requestSessao()`), nunca o corpo. Nada aqui lê nome, código nem versão.
 */
export class RespostasDoPapelRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /** O aluno já tem tentativa nesta aplicação (a leitura ou o lançamento à mão a criou). Pela chave única `(escola, ano, aplicação, aluno)`. */
  async hasTentativa(aplicacaoId: string, alunoId: string): Promise<boolean> {
    const [linha] = await this.banco
      .select({ id: tentativaAtividade.id })
      .from(tentativaAtividade)
      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
    return linha !== undefined
  }

  /**
   * A tentativa da prova no papel: **iniciada e enviada no mesmo instante**, com `envio = 'papel'`, sem limite (o relógio é o do banco). O gatilho `tentativa_atividade_envio_do_modo` só deixa o `papel` na aplicação `papel_foto` e o exige nela, e o check do
   * envio exige `enviada_em`. Sem `on conflict`: a trava da folha serializa quem escreve, e um `23505` aqui seria defeito.
   */
  async createTentativa(aplicacaoId: string, alunoId: string): Promise<void> {
    await this.banco.insert(tentativaAtividade).values({ escolaId: requireEscolaId(), anoLetivoId: requireAnoEmCurso(), atividadeAplicadaId: aplicacaoId, alunoId, enviadaEm: sql`now()`, envio: 'papel' })
  }

  /** As respostas gravadas do aluno nesta aplicação, na numeração original, na ordem das questões: o que a comparação e o `409` precisam, sem a origem. */
  async respostas(aplicacaoId: string, alunoId: string): Promise<RespostaGravada[]> {
    return this.banco
      .select({ questao: respostaAtividade.questao, alternativa: respostaAtividade.alternativa, anulada: respostaAtividade.anulada })
      .from(respostaAtividade)
      .where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
      .orderBy(asc(respostaAtividade.questao))
  }

  /** Grava as respostas de uma tentativa que ainda não tem nenhuma. O autor é o professor da sessão. */
  async saveRespostas(aplicacaoId: string, alunoId: string, respostas: readonly RespostaParaGravar[]): Promise<void> {
    if (respostas.length === 0) throw new InvariantException('gravação sem respostas')
    const registradaPor = requestSessao().usuarioId
    await this.banco.insert(respostaAtividade).values(
      respostas.map((resposta) => ({
        escolaId: requireEscolaId(),
        anoLetivoId: requireAnoEmCurso(),
        atividadeAplicadaId: aplicacaoId,
        alunoId,
        questao: resposta.questao,
        alternativa: resposta.alternativa,
        anulada: resposta.anulada,
        origem: resposta.origem,
        registradaPor,
      })),
    )
  }

  /** Troca as respostas do aluno por outras: apaga todas e grava as novas, na mesma transação de quem chama. A questão que a leitura nova não traz não fica com a letra antiga. */
  async substituir(aplicacaoId: string, alunoId: string, respostas: readonly RespostaParaGravar[]): Promise<void> {
    await this.#deleteRespostas(aplicacaoId, alunoId)
    await this.saveRespostas(aplicacaoId, alunoId, respostas)
  }

  /**
   * Desfaz o que o aluno tem nesta aplicação (6.0): apaga a tentativa, e as respostas vão com ela, na mesma instrução, pela FK `resposta_atividade_tentativa_fk` (`on delete cascade`): ninguém vê uma tentativa sem respostas nem respostas sem tentativa.
   * Devolve se havia tentativa: o desfazer de quem não tem nada é `204` sem auditoria, e o chamador só audita o que de fato desfez. A folha em si não muda: o código dela segue valendo e a leitura grava de novo. Roda sob a trava da folha de quem chama.
   */
  async desfazer(aplicacaoId: string, alunoId: string): Promise<boolean> {
    const apagadas = await this.banco
      .delete(tentativaAtividade)
      .where(and(eq(tentativaAtividade.escolaId, requireEscolaId()), eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()), eq(tentativaAtividade.atividadeAplicadaId, aplicacaoId), eq(tentativaAtividade.alunoId, alunoId)))
      .returning({ id: tentativaAtividade.id })
    return apagadas.length > 0
  }

  async #deleteRespostas(aplicacaoId: string, alunoId: string): Promise<void> {
    await this.banco
      .delete(respostaAtividade)
      .where(and(eq(respostaAtividade.escolaId, requireEscolaId()), eq(respostaAtividade.anoLetivoId, requireAnoEmCurso()), eq(respostaAtividade.atividadeAplicadaId, aplicacaoId), eq(respostaAtividade.alunoId, alunoId)))
  }
}
