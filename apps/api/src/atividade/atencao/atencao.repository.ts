import { artefato, atividadeAplicada, contestacaoDeQuestao, correcao, entrega, extensaoDeTempo, requireAnoEmCurso, requireEscolaId, tentativaAtividade, usuario, vinculo, type AcertoNaAtividade, type AplicacaoDaAtividade, type Database, type DatabaseTransaction, type TentativaDoEnvio } from '@educa/core'
import { MAXIMO_DE_CONTESTACOES_NA_FICHA, type DiagnosticoGravado, type EstadoDeContestacao, type EstadoDeEntrega, type EstadoDeVinculo, type ExtensaoDoLimite } from '@educa/shared'
import { and, asc, desc, eq, inArray, isNull, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import type { DisciplinasDaLeitura } from '../desempenho/desempenho.repository.js'

/** Um aluno que está na turma agora, com o instante em que o vínculo atual dele começou. */
export interface AlunoDaTurma {
  readonly alunoId: string
  readonly nome: string
  readonly desde: Date
}

/** Um vínculo de aluno de uma pessoa na turma, no que a ficha pergunta: se ela ainda está nela, e desde quando. */
export interface VinculoDoAlunoNaTurma extends AlunoDaTurma {
  readonly estado: EstadoDeVinculo
  readonly desativadoEm: Date | null
}

/** O estado de um lote em que o aluno tem correção, com a aplicação dele. */
export interface LoteDoAluno {
  readonly atividadeAplicadaId: string
  readonly estado: EstadoDeEntrega
}

/** Uma aplicação de uma atividade à turma. `atividadeId` e `titulo` são os do artefato original, o que a adaptada também traz. */
export interface AplicacaoDaTurma extends AplicacaoDaAtividade {
  readonly id: string
  readonly titulo: string
  readonly encerradaEm: Date | null
}

/** A tentativa de um aluno numa aplicação, com o que `envioDaTentativa` pede para dizer se ela é entrega, e o começo e o limite base, de onde sai o limite efetivo. */
export interface TentativaDaTurma extends TentativaDoEnvio {
  readonly alunoId: string
  readonly atividadeAplicadaId: string
  readonly iniciadaEm: Date
  /** `limite_base_em`: nulo quando a aplicação não tem janela, e então a tentativa não tem limite. */
  readonly limiteBaseEm: Date | null
}

/**
 * Uma contestação do aluno, com o que a `situacao` dela pede: o gabarito do artefato da aplicação e o gravado no lote aprovado em que ele está (`null` no lote que não o gravou). **Sem a justificativa da recusa e sem quem decidiu** (docs/lgpd.md, a contestação de questão).
 */
export interface ContestacaoDoAlunoNaAplicacao {
  readonly atividadeAplicadaId: string
  readonly questao: number
  readonly alternativa: number
  readonly estado: EstadoDeContestacao
  readonly criadaEm: Date
  readonly decididaEm: Date | null
  readonly gabaritoDoArtefato: number[]
  readonly gabaritoDoLote: number[] | null
}

/** Uma extensão de tempo de uma aplicação: de um aluno, ou da turma inteira (`alunoId` nulo). */
export interface ExtensaoDaAplicacao extends ExtensaoDoLimite {
  readonly atividadeAplicadaId: string
}

const artefatoDaAplicacao = and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId))
/** A atividade é o artefato original: o da versão adaptada aponta para ele em `origem_id`. */
const idDaAtividade = sql<string>`coalesce(${artefato.origemId}, ${artefato.id})`
/** O começo do vínculo: o `decidido_em`; a coluna aceita nulo, e então vale a criação dele. */
const inicioDoVinculo = sql<Date>`coalesce(${vinculo.decididoEm}, ${vinculo.criadoEm})`.mapWith(vinculo.criadoEm)
const usuarioDoVinculo = and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId))

/** O acerto de um aluno numa habilidade, somado entre as atividades dos lotes aprovados. `codigo` nulo é a questão sem habilidade da BNCC (classificacao-bncc, 10.0): a contagem dela é uma linha à parte. */
export type AcertoDoAlunoNaHabilidade = Omit<AcertoNaAtividade, 'atividadeId'>

/** O diagnóstico gravado de um aluno num lote, com a atividade dele. */
interface CorrecaoLida {
  readonly alunoId: string
  readonly atividadeId: string
  readonly porHabilidade: DiagnosticoGravado
}

/**
 * Na ordem do código, com a questão sem habilidade (`null`) no fim. A ordem é a do `localeCompare` do Node, e não a do collation do banco: com os códigos da BNCC, em maiúsculas e algarismos, as duas dão o mesmo; código de outra forma
 * (letra minúscula, acento) pode separá-las.
 */
const porCodigo = (um: AcertoNaAtividade, outro: AcertoNaAtividade): number => Number(um.codigo === null) - Number(outro.codigo === null) || (um.codigo ?? '').localeCompare(outro.codigo ?? '')

/** Soma os diagnósticos por aluno, habilidade e atividade (a original, a adaptada e a segunda chamada são a mesma), na ordem de `porCodigo`. */
function somarAcertos(correcoes: readonly CorrecaoLida[]): AcertoNaAtividade[] {
  const somas = new Map<string, AcertoNaAtividade>()
  for (const { alunoId, atividadeId, porHabilidade } of correcoes) {
    for (const { codigo, acertos, total } of porHabilidade) {
      const chave = JSON.stringify([alunoId, codigo, atividadeId])
      const antes = somas.get(chave) ?? { alunoId, codigo, atividadeId, acertos: 0, total: 0 }
      somas.set(chave, { ...antes, acertos: antes.acertos + acertos, total: antes.total + total })
    }
  }
  return [...somas.values()].sort(porCodigo)
}

/**
 * Os fatos de "Atenção na turma" (atencao-na-turma, 3.0, 5.0 e 6.0; Tech Spec, seção 5, passo 1; D88), na escola e no ano letivo do contexto: quem está na turma, o vínculo de um aluno nela, o que foi aplicado a ela, o acerto
 * dos lotes **aprovados**, as tentativas, as extensões de tempo, o estado dos lotes de um aluno e as contestações dele. Quem pode ler é decidido antes, por `disciplinasDaProfessora` (e, no desempenho da turma, que lê `acertosPorAlunoEHabilidade`, por `turmaDaEscola`); as leituras daqui recebem as disciplinas, ou os ids das aplicações que `aplicacoes` devolveu, e não conferem quem pede.
 * Nenhuma lê o Tutor nem a saída da aba (D88; regra 70, item 7).
 */
export class AtencaoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  /** Os alunos da turma agora: vínculo de aluno `confirmado`, de usuário ativo, em ordem de nome e, no nome repetido, de id. `desde` é o começo desse vínculo (`inicioDoVinculo`). */
  alunos(turmaId: string): Promise<AlunoDaTurma[]> {
    return this.banco
      .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo })
      .from(vinculo)
      .innerJoin(usuario, usuarioDoVinculo)
      .where(
        and(
          eq(vinculo.escolaId, requireEscolaId()),
          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
          eq(vinculo.turmaId, turmaId),
          eq(vinculo.papel, 'aluno'),
          eq(vinculo.estado, 'confirmado'),
          isNull(usuario.desativadoEm),
        ),
      )
      .orderBy(asc(usuario.nome), asc(usuario.id))
  }

  /**
   * O fato (d) da ficha (Tech Spec, seção 5, passo 5): os vínculos de **aluno** desta pessoa nesta turma, só o `confirmado` e o `encerrado`, o do usuário desativado inclusive. Lista vazia é quem nunca foi aluno dela
   * no ano em curso (o pendente e o contestado não contam). Saem do mais antigo para o mais novo. Quem decide o que cada um mostra é o service.
   */
  vinculosDoAluno(turmaId: string, alunoId: string): Promise<VinculoDoAlunoNaTurma[]> {
    return this.banco
      .select({ alunoId: usuario.id, nome: usuario.nome, desde: inicioDoVinculo, estado: vinculo.estado, desativadoEm: usuario.desativadoEm })
      .from(vinculo)
      .innerJoin(usuario, usuarioDoVinculo)
      .where(
        and(
          eq(vinculo.escolaId, requireEscolaId()),
          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
          eq(vinculo.turmaId, turmaId),
          eq(vinculo.usuarioId, alunoId),
          eq(vinculo.papel, 'aluno'),
          inArray(vinculo.estado, ['confirmado', 'encerrado']),
        ),
      )
      .orderBy(asc(vinculo.criadoEm), asc(vinculo.id))
  }

  /** Todas as aplicações da turma nas disciplinas dadas, abertas e encerradas, as segundas chamadas inclusive, da mais antiga para a mais nova. */
  aplicacoes(turmaId: string, disciplinas: readonly string[]): Promise<AplicacaoDaTurma[]> {
    const original = alias(artefato, 'original')
    return this.banco
      .select({
        id: atividadeAplicada.id,
        atividadeId: original.id,
        titulo: original.titulo,
        estado: atividadeAplicada.estado,
        aplicadaEm: atividadeAplicada.aplicadaEm,
        encerradaEm: atividadeAplicada.encerradaEm,
        segundaChamadaDe: atividadeAplicada.segundaChamadaDe,
      })
      .from(atividadeAplicada)
      .innerJoin(artefato, artefatoDaAplicacao)
      .innerJoin(original, and(eq(original.escolaId, artefato.escolaId), eq(original.anoLetivoId, artefato.anoLetivoId), eq(original.id, idDaAtividade)))
      .where(
        and(
          eq(atividadeAplicada.escolaId, requireEscolaId()),
          eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
          eq(atividadeAplicada.turmaId, turmaId),
          inArray(artefato.disciplinaId, [...disciplinas]),
        ),
      )
      .orderBy(asc(atividadeAplicada.aplicadaEm), asc(atividadeAplicada.id))
  }

  /**
   * O acerto de cada aluno em cada habilidade e atividade, nos lotes **aprovados** da turma nas disciplinas dadas, na ordem do código, com a questão sem habilidade no fim: o pendente, o rejeitado e o substituído não entram, e o
   * aprovado anterior vale até a aprovação do recorrigido. `todas` é a leitura da coordenação no desempenho da turma. Com `alunoId`, só o dele (a ficha). Turma sem lote aprovado, ou sem nenhum nas disciplinas dadas, não lê mais nada.
   *
   * São quatro leituras de uma tabela cada (os lotes, as aplicações deles, os artefatos nas disciplinas e as correções), somadas aqui, e não num `join`. A escola que acabou de aprovar os primeiros lotes ainda não está na estatística do
   * banco: o planejador estima uma linha em cada tabela e junta em laços aninhados sem o id na condição do índice, e o custo cresce com o produto dos lotes pelas correções, muito além do prazo da consulta
   * (`tasks/correcoes/2026-12-05-acertos-com-estatistica-velha.md`).
   *
   * **A `correcao` só é lida pelos `entrega_id` dos lotes aprovados** das disciplinas dadas: é daí que vem a garantia de que o diagnóstico só sai de lote que a professora aprovou. Quem a ler direto pela turma a perde.
   * As correções desses lotes vêm todas para a memória do processo, uma por aluno e lote (9.000 com 200 lotes de 45 alunos): o custo é linear nas correções da turma.
   *
   * Em READ COMMITTED cada leitura pode ver o banco num momento diferente: quem chama abre a transação `repeatable read`, como os três services daqui e o do desempenho.
   */
  async acertos(turmaId: string, disciplinas: DisciplinasDaLeitura, alunoId?: string): Promise<AcertoNaAtividade[]> {
    const escolaId = requireEscolaId()
    const anoLetivoId = requireAnoEmCurso()
    const aprovadas = await this.banco
      .select({ id: entrega.id, atividadeAplicadaId: entrega.atividadeAplicadaId })
      .from(entrega)
      .where(and(eq(entrega.escolaId, escolaId), eq(entrega.anoLetivoId, anoLetivoId), eq(entrega.turmaId, turmaId), eq(entrega.estado, 'aprovada')))
    // Só o lote de correção tem atividade aplicada (`entrega_alvo_do_tipo`): a versão adaptada aprovada sai aqui.
    const lotes = aprovadas.flatMap(({ id, atividadeAplicadaId }) => (atividadeAplicadaId === null ? [] : [{ id, atividadeAplicadaId }]))
    if (lotes.length === 0) return []
    const aplicadas = await this.banco
      .select({ id: atividadeAplicada.id, artefatoId: atividadeAplicada.artefatoId })
      .from(atividadeAplicada)
      .where(and(eq(atividadeAplicada.escolaId, escolaId), eq(atividadeAplicada.anoLetivoId, anoLetivoId), inArray(atividadeAplicada.id, lotes.map((lote) => lote.atividadeAplicadaId))))
    const dasDisciplinas = await this.banco
      .select({ id: artefato.id, atividadeId: idDaAtividade })
      .from(artefato)
      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), inArray(artefato.id, aplicadas.map((aplicada) => aplicada.artefatoId)), disciplinas === 'todas' ? undefined : inArray(artefato.disciplinaId, [...disciplinas])))
    const atividadeDoArtefato = new Map(dasDisciplinas.map(({ id, atividadeId }) => [id, atividadeId]))
    const atividadeDaAplicacao = new Map(aplicadas.map(({ id, artefatoId }) => [id, atividadeDoArtefato.get(artefatoId)]))
    // Os lotes das disciplinas pedidas, cada um com a atividade dele.
    const atividadeDoLote = new Map(
      lotes.flatMap(({ id, atividadeAplicadaId }) => {
        const atividadeId = atividadeDaAplicacao.get(atividadeAplicadaId)
        return atividadeId === undefined ? [] : [[id, atividadeId] as const]
      }),
    )
    if (atividadeDoLote.size === 0) return []
    const correcoes = await this.banco
      .select({ alunoId: correcao.alunoId, entregaId: correcao.entregaId, porHabilidade: correcao.porHabilidade })
      .from(correcao)
      .where(
        and(
          eq(correcao.escolaId, escolaId),
          eq(correcao.anoLetivoId, anoLetivoId),
          inArray(correcao.entregaId, [...atividadeDoLote.keys()]),
          alunoId === undefined ? undefined : eq(correcao.alunoId, alunoId),
        ),
      )
    return somarAcertos(
      correcoes.flatMap(({ entregaId, ...lida }) => {
        const atividadeId = atividadeDoLote.get(entregaId)
        return atividadeId === undefined ? [] : [{ ...lida, atividadeId }]
      }),
    )
  }

  /** `acertos` somado entre as atividades: o acerto por aluno e habilidade que o desempenho da turma mostra. Quem chama abre a transação `repeatable read`. */
  async acertosPorAlunoEHabilidade(turmaId: string, disciplinas: DisciplinasDaLeitura): Promise<AcertoDoAlunoNaHabilidade[]> {
    const somas = new Map<string, AcertoDoAlunoNaHabilidade>()
    for (const { alunoId, codigo, acertos, total } of await this.acertos(turmaId, disciplinas)) {
      const chave = JSON.stringify([alunoId, codigo])
      const antes = somas.get(chave) ?? { alunoId, codigo, acertos: 0, total: 0 }
      somas.set(chave, { ...antes, acertos: antes.acertos + acertos, total: antes.total + total })
    }
    return [...somas.values()]
  }

  /** As tentativas das aplicações dadas (as que `aplicacoes` devolveu: a turma e as disciplinas vêm delas), com o `now()` do banco na mesma leitura. Com `alunoId`, só as dele (a ficha). Sem aplicação nenhuma, não há consulta. */
  tentativas(atividadeAplicadaIds: readonly string[], alunoId?: string): Promise<TentativaDaTurma[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({
        alunoId: tentativaAtividade.alunoId,
        atividadeAplicadaId: tentativaAtividade.atividadeAplicadaId,
        enviadaEm: tentativaAtividade.enviadaEm,
        envio: tentativaAtividade.envio,
        iniciadaEm: tentativaAtividade.iniciadaEm,
        limiteBaseEm: tentativaAtividade.limiteBaseEm,
        agora: sql`now()`.mapWith(tentativaAtividade.iniciadaEm),
      })
      .from(tentativaAtividade)
      .where(
        and(
          eq(tentativaAtividade.escolaId, requireEscolaId()),
          eq(tentativaAtividade.anoLetivoId, requireAnoEmCurso()),
          inArray(tentativaAtividade.atividadeAplicadaId, [...atividadeAplicadaIds]),
          alunoId === undefined ? undefined : eq(tentativaAtividade.alunoId, alunoId),
        ),
      )
  }

  /** O resto do fato (c), só para a `correcao` das entregas da ficha: o estado de cada lote em que o aluno tem correção, nas aplicações dadas (as que `aplicacoes` devolveu). Sem aplicação nenhuma, não há consulta. */
  lotesDoAluno(atividadeAplicadaIds: readonly string[], alunoId: string): Promise<LoteDoAluno[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({ atividadeAplicadaId: correcao.atividadeAplicadaId, estado: entrega.estado })
      .from(correcao)
      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId)))
      .where(and(eq(correcao.escolaId, requireEscolaId()), eq(correcao.anoLetivoId, requireAnoEmCurso()), eq(correcao.alunoId, alunoId), inArray(correcao.atividadeAplicadaId, [...atividadeAplicadaIds])))
  }

  /**
   * O fato (e), só da ficha: as contestações do aluno nas aplicações dadas (as que `aplicacoes` devolveu), cada uma com o gabarito do lote **aprovado** em que ele está nela. Saem as abertas primeiro (sem data de decisão) e depois as decididas, da decisão mais
   * recente para a mais antiga; no empate, a criada por último, e então o id. Lê no máximo uma a mais que o teto da ficha, para quem chama saber que cortou. Sem aplicação nenhuma, não há consulta.
   */
  contestacoes(atividadeAplicadaIds: readonly string[], alunoId: string): Promise<ContestacaoDoAlunoNaAplicacao[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({
        atividadeAplicadaId: contestacaoDeQuestao.atividadeAplicadaId,
        questao: contestacaoDeQuestao.questao,
        alternativa: contestacaoDeQuestao.alternativa,
        estado: contestacaoDeQuestao.estado,
        criadaEm: contestacaoDeQuestao.criadaEm,
        decididaEm: contestacaoDeQuestao.decididaEm,
        gabaritoDoArtefato: sql<number[]>`jsonb_path_query_array(${artefato.conteudo}, '$.questoes[*].gabarito')`,
        gabaritoDoLote: entrega.gabarito,
      })
      .from(contestacaoDeQuestao)
      .innerJoin(atividadeAplicada, and(eq(atividadeAplicada.escolaId, contestacaoDeQuestao.escolaId), eq(atividadeAplicada.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(atividadeAplicada.id, contestacaoDeQuestao.atividadeAplicadaId)))
      .innerJoin(artefato, artefatoDaAplicacao)
      .innerJoin(
        correcao,
        and(eq(correcao.escolaId, contestacaoDeQuestao.escolaId), eq(correcao.anoLetivoId, contestacaoDeQuestao.anoLetivoId), eq(correcao.atividadeAplicadaId, contestacaoDeQuestao.atividadeAplicadaId), eq(correcao.alunoId, contestacaoDeQuestao.alunoId)),
      )
      .innerJoin(entrega, and(eq(entrega.escolaId, correcao.escolaId), eq(entrega.anoLetivoId, correcao.anoLetivoId), eq(entrega.id, correcao.entregaId), eq(entrega.estado, 'aprovada')))
      .where(and(eq(contestacaoDeQuestao.escolaId, requireEscolaId()), eq(contestacaoDeQuestao.anoLetivoId, requireAnoEmCurso()), eq(contestacaoDeQuestao.alunoId, alunoId), inArray(contestacaoDeQuestao.atividadeAplicadaId, [...atividadeAplicadaIds])))
      .orderBy(sql`${contestacaoDeQuestao.decididaEm} desc nulls first`, desc(contestacaoDeQuestao.criadaEm), desc(contestacaoDeQuestao.id))
      .limit(MAXIMO_DE_CONTESTACOES_NA_FICHA + 1)
  }

  /** As extensões de tempo das aplicações dadas (as que `aplicacoes` devolveu), as de cada aluno e as da turma: `limiteDaTentativa` escolhe as que valem para cada um. Sem aplicação nenhuma, não há consulta. */
  extensoes(atividadeAplicadaIds: readonly string[]): Promise<ExtensaoDaAplicacao[]> {
    if (atividadeAplicadaIds.length === 0) return Promise.resolve([])
    return this.banco
      .select({ atividadeAplicadaId: extensaoDeTempo.atividadeAplicadaId, alunoId: extensaoDeTempo.alunoId, minutos: extensaoDeTempo.minutos })
      .from(extensaoDeTempo)
      .where(and(eq(extensaoDeTempo.escolaId, requireEscolaId()), eq(extensaoDeTempo.anoLetivoId, requireAnoEmCurso()), inArray(extensaoDeTempo.atividadeAplicadaId, [...atividadeAplicadaIds])))
  }
}
