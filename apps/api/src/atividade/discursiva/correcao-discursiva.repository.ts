import {
  artefato,
  atividadeAplicada,
  correcaoDiscursiva,
  discursivaEscrita,
  requireAnoEmCurso,
  requireEscolaId,
  requestSessao,
  respostaDiscursiva,
  tentativaAtividade,
  usuario,
  validacaoDoLote,
  type AplicacaoTravada,
  type Database,
  type DatabaseTransaction,
} from '@educa/core'
import { InvariantException } from '@educa/shared'
import { and, asc, eq, inArray, sql, type SQL } from 'drizzle-orm'
import { comVinculoConfirmadoDoProfessor, disciplinaDoArtefato } from '../../assistente/turma-do-professor.repository.js'

/** A aplicação como a correção da discursiva a lê: a travada do encerramento (o estado, a turma, a disciplina, o modo e o conteúdo do artefato, que a reabertura passa ao `corrigirLote`) e a opção da correção cega. **A `semente_da_cega` não sai daqui:** a `ref` se calcula no banco. */
export interface AplicacaoParaCorrigir extends AplicacaoTravada {
  readonly correcaoCega: boolean
}

/** Quem abriu a prova, com o texto que escreveu nesta discursiva (`null` quando não há linha) e a `ref` opaca. O nome só vem quando o chamador o pede. */
export interface RespostaLida {
  readonly ref: string
  readonly alunoId: string
  readonly texto: string | null
  /** O texto tem algum caractere além de espaço, tabulação e quebra de linha: a mesma expressão do gatilho da validação (`discursivaEscrita`). Falso na em branco, com ou sem linha. */
  readonly escrita: boolean
  readonly nome: string | null
}

/** A versão mais nova da correção de uma resposta, aprovada ou não. */
export interface CorrecaoLida {
  readonly alunoId: string
  readonly versao: number
  readonly niveis: number[] | null
  readonly devolutiva: string | null
  readonly corrigidaEm: Date
  readonly aprovadaEm: Date | null
}

/** O que o `PUT` grava: o que o professor marcou e escreveu, e se o nome estava escondido na hora. */
export interface CorrecaoParaSalvar {
  readonly atividadeAplicadaId: string
  readonly alunoId: string
  readonly numero: number
  readonly niveis: number[] | null
  readonly devolutiva: string | null
  readonly cega: boolean
}

const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))

/**
 * A correção da discursiva e da redação no banco (discursiva-e-redacao, 7.0; Tech Spec §4, §5.5 e §6). **Quem lê e quem corrige é o professor com vínculo `confirmado` na turma da aplicação e na disciplina do artefato** (regra 10, itens 3 e 4):
 * escola e ano vêm do contexto, a turma e a disciplina, da própria linha. A turma de hoje do aluno nunca entra: o transferido segue na aplicação em que escreveu. Nenhuma coluna daqui guarda nota ou texto gerado por IA (D55; regra 70, item 2a).
 *
 * A `ref` é `md5(semente_da_cega || aluno_id)`, calculada no banco com a semente da própria aplicação: a semente nunca chega ao código, e a ordem da correção é a da `ref`.
 */
export class CorrecaoDiscursivaRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  #noAlcance(id: string): SQL | undefined {
    return and(
      eq(atividadeAplicada.escolaId, requireEscolaId()),
      eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
      eq(atividadeAplicada.id, id),
      comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
    )
  }

  #aplicacao(id: string) {
    return this.banco
      .select({ id: atividadeAplicada.id, turmaId: atividadeAplicada.turmaId, estado: atividadeAplicada.estado, disciplinaId: artefato.disciplinaId, modo: atividadeAplicada.modo, correcaoCega: atividadeAplicada.correcaoCega, conteudo: artefato.conteudo })
      .from(atividadeAplicada)
      .innerJoin(artefato, artefatoDaAplicacao)
      .where(this.#noAlcance(id))
  }

  /** A aplicação no alcance do professor, sem travar: o que o `GET` lê. */
  async aplicacao(id: string): Promise<AplicacaoParaCorrigir | undefined> {
    const [linha] = await this.#aplicacao(id)
    return linha
  }

  /**
   * A aplicação no alcance, **travada até o fim da transação** (`for update`): a aprovação (`for key share`), a reabertura e outra correção esperam, e quem chega depois relê o estado (regra 80, item 7). É a primeira
   * trava do `PUT`, antes de ler qualquer versão.
   */
  async aplicacaoTravada(id: string): Promise<AplicacaoParaCorrigir | undefined> {
    const [linha] = await this.#aplicacao(id).for('update', { of: atividadeAplicada })
    return linha
  }

  /**
   * `md5(semente || aluno)`: a `ref` da resposta, opaca e estável. A semente é lida **no banco**, por uma subconsulta de uma linha (escola, ano e id da aplicação), e nunca chega ao código: a consulta de cima fica numa tabela só (`tentativa_atividade`),
   * e o plano dela não depende de o banco já conhecer a escola (regra 80, item 8).
   */
  #ref(id: string): SQL<string> {
    const semente = sql<string>`(select ${atividadeAplicada.sementeDaCega}::text from ${atividadeAplicada} where ${and(eq(atividadeAplicada.escolaId, requireEscolaId()), eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()), eq(atividadeAplicada.id, id))})`
    return sql<string>`md5(${semente} || ${tentativaAtividade.alunoId}::text)`
  }

  #daAplicacao(id: string) {
    return and(
      eq(tentativaAtividade.escolaId, requireEscolaId()),
      eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()),
      eq(tentativaAtividade.atividadeAplicadaId, id),
    )
  }

  /**
   * Todo aluno que abriu a prova, **na ordem da `ref`**, com o texto desta discursiva (a em branco sem linha também). Não confere quem pede: o service chama depois de achar a aplicação no alcance (`aplicacao`, na mesma transação). O nome só é
   * lido quando `comNome`: na correção cega nem chega ao código. São três leituras de uma tabela só, juntadas aqui: a junção das quatro tabelas deixava o plano escolher o índice só pela escola quando a escola ainda não estava na estatística.
   */
  async respostas(id: string, numero: number, comNome: boolean): Promise<RespostaLida[]> {
    const tentativas = await this.consultaDasTentativas(id)
    // Uma depois da outra: no service, `this.banco` é a transação, uma conexão só, e o `pg` 9 deixa de aceitar duas consultas ao mesmo tempo nela.
    const textos = await this.consultaDosTextos(id, numero)
    const nomes = comNome ? await this.consultaDosNomes(tentativas.map(({ alunoId }) => alunoId)) : []
    const textoDe = new Map(textos.map((linha) => [linha.alunoId, linha]))
    const nomeDe = new Map(nomes.map((linha) => [linha.id, linha.nome]))
    return tentativas.map(({ ref, alunoId }) => ({ ref, alunoId, texto: textoDe.get(alunoId)?.texto ?? null, escrita: textoDe.get(alunoId)?.escrita ?? false, nome: nomeDe.get(alunoId) ?? null }))
  }

  /** @internal Pública só para o `EXPLAIN` de `correcao-discursiva.int.test.ts`. Quem abriu a prova, com a `ref`, na ordem dela: pela chave única da tentativa (escola, ano, aplicação). */
  consultaDasTentativas(id: string) {
    const ref = this.#ref(id)
    return this.banco.select({ ref, alunoId: tentativaAtividade.alunoId }).from(tentativaAtividade).where(this.#daAplicacao(id)).orderBy(sql`${ref} collate "C"`)
  }

  /** @internal Pública só para o `EXPLAIN`. O texto de cada aluno nesta discursiva e se ele é escrito (`discursivaEscrita`): pela chave única da resposta (escola, ano, aplicação). */
  consultaDosTextos(id: string, numero: number) {
    return this.banco
      .select({ alunoId: respostaDiscursiva.alunoId, texto: respostaDiscursiva.texto, escrita: sql<boolean>`${discursivaEscrita}` })
      .from(respostaDiscursiva)
      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.numero, numero)))
  }

  /** @internal Pública só para o `EXPLAIN`. O nome de cada aluno da lista, pela chave do usuário (escola e id). Lista vazia não lê nada. */
  consultaDosNomes(alunoIds: readonly string[]) {
    return this.banco
      .select({ id: usuario.id, nome: usuario.nome })
      .from(usuario)
      .where(and(eq(usuario.escolaId, requireEscolaId()), inArray(usuario.id, [...alunoIds])))
  }

  /** O aluno da `ref`, entre os que abriram a prova **desta** aplicação: `ref` de outra aplicação, de tentativa apagada ou malformada não acha ninguém. Não confere quem pede: o service chama depois de achar a aplicação no alcance (`aplicacaoTravada`, na mesma transação). */
  async alunoDaRef(id: string, ref: string): Promise<string | undefined> {
    const [linha] = await this.banco
      .select({ alunoId: tentativaAtividade.alunoId })
      .from(tentativaAtividade)
      .where(and(this.#daAplicacao(id), sql`${this.#ref(id)} = ${ref}`))
    return linha?.alunoId
  }

  /** O nome do aluno, para devolver depois de a correção revelar o nome. Não confere quem pede nem de que aplicação é o aluno: o service chama depois de achar a aplicação no alcance e de o `alunoDaRef` achar o aluno nela. */
  async nomeDoAluno(alunoId: string): Promise<string | undefined> {
    const [linha] = await this.banco
      .select({ nome: usuario.nome })
      .from(usuario)
      .where(and(eq(usuario.escolaId, requireEscolaId()), eq(usuario.id, alunoId)))
    return linha?.nome
  }

  /** A resposta do aluno nesta discursiva é escrita (`discursivaEscrita`)? A que não tem linha, ou só tem espaço, é em branco. Não confere quem pede: o service chama depois de achar a aplicação no alcance. */
  async escrita(id: string, alunoId: string, numero: number): Promise<boolean> {
    const [linha] = await this.banco
      .select({ escrita: sql<boolean>`${discursivaEscrita}` })
      .from(respostaDiscursiva)
      .where(and(eq(respostaDiscursiva.escolaId, requireEscolaId()), eq(respostaDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(respostaDiscursiva.atividadeAplicadaId, id), eq(respostaDiscursiva.alunoId, alunoId), eq(respostaDiscursiva.numero, numero)))
    return linha?.escrita === true
  }

  /** A versão mais nova da correção de cada aluno nesta discursiva. Não confere quem pede: o service chama depois de achar a aplicação no alcance. */
  async correcoes(id: string, numero: number): Promise<CorrecaoLida[]> {
    return this.banco
      .selectDistinctOn([correcaoDiscursiva.alunoId], {
        alunoId: correcaoDiscursiva.alunoId,
        versao: correcaoDiscursiva.versao,
        niveis: correcaoDiscursiva.niveis,
        devolutiva: correcaoDiscursiva.devolutiva,
        corrigidaEm: correcaoDiscursiva.corrigidaEm,
        aprovadaEm: correcaoDiscursiva.aprovadaEm,
      })
      .from(correcaoDiscursiva)
      .where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.numero, numero)))
      .orderBy(asc(correcaoDiscursiva.alunoId), sql`${correcaoDiscursiva.versao} desc`)
  }

  /**
   * A versão mais nova da correção de um aluno em cada discursiva da aplicação (o que a tela "Lançar as discursivas" mostra; assistente-e-papel-na-discursiva, 7.0), pelo prefixo (escola, aplicação, aluno) do índice único. O número sem versão não
   * volta. Não confere quem pede: o service chama depois de achar a aplicação no alcance e o aluno no lote.
   */
  async correcoesDoAluno(id: string, alunoId: string): Promise<(CorrecaoLida & { readonly numero: number })[]> {
    return this.banco
      .selectDistinctOn([correcaoDiscursiva.numero], {
        numero: correcaoDiscursiva.numero,
        alunoId: correcaoDiscursiva.alunoId,
        versao: correcaoDiscursiva.versao,
        niveis: correcaoDiscursiva.niveis,
        devolutiva: correcaoDiscursiva.devolutiva,
        corrigidaEm: correcaoDiscursiva.corrigidaEm,
        aprovadaEm: correcaoDiscursiva.aprovadaEm,
      })
      .from(correcaoDiscursiva)
      .where(
        and(
          eq(correcaoDiscursiva.escolaId, requireEscolaId()),
          eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()),
          eq(correcaoDiscursiva.atividadeAplicadaId, id),
          eq(correcaoDiscursiva.alunoId, alunoId),
        ),
      )
      .orderBy(asc(correcaoDiscursiva.numero), sql`${correcaoDiscursiva.versao} desc`)
  }

  /** A versão mais nova da correção de **um** aluno nesta discursiva. Não confere quem pede: o service chama depois de achar a aplicação no alcance. */
  async correcaoDe(id: string, alunoId: string, numero: number): Promise<CorrecaoLida | undefined> {
    const [linha] = await this.banco
      .select({
        alunoId: correcaoDiscursiva.alunoId,
        versao: correcaoDiscursiva.versao,
        niveis: correcaoDiscursiva.niveis,
        devolutiva: correcaoDiscursiva.devolutiva,
        corrigidaEm: correcaoDiscursiva.corrigidaEm,
        aprovadaEm: correcaoDiscursiva.aprovadaEm,
      })
      .from(correcaoDiscursiva)
      .where(and(eq(correcaoDiscursiva.escolaId, requireEscolaId()), eq(correcaoDiscursiva.anoLetivoId, requireAnoEmCurso()), eq(correcaoDiscursiva.atividadeAplicadaId, id), eq(correcaoDiscursiva.alunoId, alunoId), eq(correcaoDiscursiva.numero, numero)))
      .orderBy(sql`${correcaoDiscursiva.versao} desc`)
      .limit(1)
    return linha
  }

  /** A aplicação já teve o lote aprovado: existe o registro da validação dele (D56), que nunca se apaga. Depois dela, resposta sem pendente só muda com `reabrir`. Não confere quem pede: o service chama depois de achar a aplicação no alcance. */
  async loteJaAprovado(id: string): Promise<boolean> {
    const linhas = await this.banco
      .select({ id: validacaoDoLote.id })
      .from(validacaoDoLote)
      .where(and(eq(validacaoDoLote.escolaId, requireEscolaId()), eq(validacaoDoLote.anoLetivoId, requireAnoEmCurso()), eq(validacaoDoLote.atividadeAplicadaId, id)))
      .limit(1)
    return linhas.length > 0
  }

  /**
   * Grava a correção **na pendente** da resposta: uma linha por aluno e questão (o índice parcial `correcao_discursiva_uma_pendente` é o alvo), e salvar de novo antes de aprovar muda a mesma linha. A versão nasce a seguinte da
   * mais nova gravada. Quem corrige é a pessoa da sessão e a hora é a do banco; o gatilho do banco recusa quem não é da equipe da escola. Não confere o alcance: o service o confere antes, sob a trava, e a chave estrangeira composta (escola, ano, aplicação) recusa o contexto trocado.
   */
  async save(correcao: CorrecaoParaSalvar): Promise<CorrecaoLida> {
    const escolaId = requireEscolaId()
    const anoLetivoId = requireAnoEmCurso()
    const [gravada] = await this.banco
      .insert(correcaoDiscursiva)
      .values({
        escolaId,
        anoLetivoId,
        atividadeAplicadaId: correcao.atividadeAplicadaId,
        alunoId: correcao.alunoId,
        numero: correcao.numero,
        versao: sql`coalesce((select max(v.versao) from ${correcaoDiscursiva} v where v.escola_id = ${escolaId} and v.ano_letivo_id = ${anoLetivoId} and v.atividade_aplicada_id = ${correcao.atividadeAplicadaId} and v.aluno_id = ${correcao.alunoId} and v.numero = ${correcao.numero}), 0) + 1`,
        niveis: correcao.niveis,
        devolutiva: correcao.devolutiva,
        cega: correcao.cega,
        corrigidaPor: requestSessao().usuarioId,
      })
      .onConflictDoUpdate({
        target: [correcaoDiscursiva.escolaId, correcaoDiscursiva.atividadeAplicadaId, correcaoDiscursiva.alunoId, correcaoDiscursiva.numero],
        targetWhere: sql`${correcaoDiscursiva.aprovadaEm} is null`,
        set: { niveis: correcao.niveis, devolutiva: correcao.devolutiva, cega: correcao.cega, corrigidaPor: requestSessao().usuarioId, corrigidaEm: sql`now()` },
      })
      .returning({ alunoId: correcaoDiscursiva.alunoId, versao: correcaoDiscursiva.versao, niveis: correcaoDiscursiva.niveis, devolutiva: correcaoDiscursiva.devolutiva, corrigidaEm: correcaoDiscursiva.corrigidaEm, aprovadaEm: correcaoDiscursiva.aprovadaEm })
    if (gravada === undefined) throw new InvariantException('correção da discursiva não gravada')
    return gravada
  }
}
