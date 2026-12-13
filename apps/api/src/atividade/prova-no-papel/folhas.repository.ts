import { artefato, atividadeAplicada, convocadoDaSegundaChamada, folhaResposta, requireAnoEmCurso, requireEscolaId, respostaAtividade, tentativaAtividade, turma, usuario, versaoDaProva, vinculo, type Database, type DatabaseTransaction } from '@educa/core'
import type { EstadoDeAtividadeAplicada, SituacaoDaFolha } from '@educa/shared'
import { InvariantException } from '@educa/shared'
import { and, asc, eq, isNull, sql, type AnyColumn, type SQL } from 'drizzle-orm'
import { artefatoDeOrigem, escritoAMao, naOrigemDoArtefato } from '../../artefato/artefato.repository.js'
import { comVinculoConfirmadoDoProfessor, disciplinaDoArtefato } from '../../assistente/turma-do-professor.repository.js'

/** A aplicação do papel como as rotas de folha a leem: só o que decide o alcance e o estado. Nenhuma ordem, nenhuma versão de aluno. */
export interface AplicacaoDoPapel {
  readonly id: string
  readonly turmaId: string
  readonly estado: EstadoDeAtividadeAplicada
}

/** A aplicação da lista das folhas: o que decide o alcance e o estado, mais as linhas da folha, que a tela de leitura precisa para montar a geometria. */
export interface AplicacaoDaLista extends AplicacaoDoPapel {
  /** O número de questões **objetivas** do artefato (as da folha de respostas): o mesmo em todas as versões, porque a versão só reordena. 0 na prova só de discursivas. */
  readonly questoes: number
  /** Quantas discursivas (ou a redação) o artefato tem: são as da folha à parte. */
  readonly discursivas: number
}

/** Um aluno da lista das folhas: com a folha ativa (e o código dela), ou sem folha. A versão nunca sai daqui. */
export interface AlunoDaLista {
  readonly alunoId: string
  readonly nome: string
  readonly codigo?: string
  readonly situacao: SituacaoDaFolha
}

/** A folha ativa de um aluno: a linha que a reimpressão troca. */
export interface FolhaAtiva {
  readonly id: string
  readonly versao: number
  readonly codigo: string
}

/** A folha ativa que o código da leitura achou: de quem é e em que versão. O código em si não volta, e a versão só serve à conta da ordem: nenhuma resposta ao professor a leva. */
export interface FolhaDoCodigo {
  readonly id: string
  readonly alunoId: string
  readonly versao: number
}

/**
 * A prova como os PDFs a imprimem: o título e o conteúdo do artefato (com o gabarito, que o chamador reduz às questões do aluno), o nome da turma, o dia da prova, se o aluno lê a rubrica e se nenhum modelo escreveu o artefato. O `conteudo` vem cru (`jsonb`): quem o usa o lê por
 * `conteudoDeAtividadeSchema` e copia só o que vai ao papel.
 */
export interface ProvaParaImprimir {
  readonly titulo: string
  readonly conteudo: unknown
  readonly turma: string
  readonly abreEm: Date | null
  readonly mostrarRubrica: boolean
  readonly escritoAMao: boolean
}

/** Um aluno com folha ativa, como o PDF o recebe: o nome, o código e a ordem do caderno da versão dele. A versão em si não sai da consulta. */
export interface AlunoParaImprimir {
  readonly alunoId: string
  readonly nome: string
  readonly codigo: string
  readonly ordem: unknown
}

/** As colunas da aplicação que as duas leituras trazem: uma fonte só, a mesma com e sem a trava. */
const COLUNAS_DA_APLICACAO = { id: atividadeAplicada.id, turmaId: atividadeAplicada.turmaId, estado: atividadeAplicada.estado }

const porNome = (a: AlunoDaLista, b: AlunoDaLista): number => a.nome.localeCompare(b.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId)

/**
 * O aluno que a aplicação pode convocar para a primeira folha (Tech Spec §6; prova-no-papel, 9.0; RF18): na prova de primeira chamada (`segunda_chamada_de` nulo), qualquer aluno da turma; na **segunda chamada**, só quem a professora convocou
 * (`convocado_da_segunda_chamada`). Escola e ano vêm do contexto, nas duas metades: a aplicação de outra escola ou de outro ano não é achada, e a resposta é `false` nos dois ramos. `aluno` é a coluna (ou o valor) do aluno que a consulta de fora olha.
 */
function canTerAPrimeiraFolha(aplicacaoId: string, aluno: AnyColumn | string): SQL<boolean> {
  const escolaId = requireEscolaId()
  const anoLetivoId = requireAnoEmCurso()
  return sql<boolean>`(exists (select 1 from ${atividadeAplicada} where ${atividadeAplicada.escolaId} = ${escolaId} and ${atividadeAplicada.anoLetivoId} = ${anoLetivoId} and ${atividadeAplicada.id} = ${aplicacaoId} and ${atividadeAplicada.segundaChamadaDe} is null)
    or exists (select 1 from ${convocadoDaSegundaChamada} where ${convocadoDaSegundaChamada.escolaId} = ${escolaId} and ${convocadoDaSegundaChamada.anoLetivoId} = ${anoLetivoId} and ${convocadoDaSegundaChamada.atividadeAplicadaId} = ${aplicacaoId} and ${convocadoDaSegundaChamada.alunoId} = ${aluno}))`
}

/**
 * As folhas da prova no papel (prova-no-papel, 3.0; Tech Spec §4, §6 e §7c): a lista, a primeira folha e a reimpressão. **É aqui que nasce o alcance da §6**, que a 4.0, a 5.0 e a 6.0 reaproveitam:
 *
 * - a **aplicação** é a do ano em curso da escola do contexto, `papel_foto`, em que o professor do contexto tem vínculo confirmado na turma **e na disciplina do artefato** (`turma_vinculada`; regra 10, itens 3 e 4);
 * - o **aluno** (`alunoId` da rota) vale por uma de duas portas: tem **folha ativa** nesta aplicação (o transferido depois da prova continua lido, lançado e desfeito) ou, para ganhar a primeira, está na turma de agora
 *   (`AtividadeAplicadaRepository.alunosDaTurmaEntre`, a conferência que a extensão e a segunda chamada já usam) e, **na segunda chamada, foi convocado** (`convocado_da_segunda_chamada`, a §6). Fora disso, o mesmo `404` do inexistente: nenhuma resposta confirma que o id existe.
 *
 * A aplicação de outra escola, de outro ano, de outra turma, de outra disciplina, a online e a inexistente não são achadas. Escola e ano vêm do contexto, nunca do argumento.
 */
export class FolhasRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  #aplicacaoNoAlcance(id: string): SQL | undefined {
    return and(
      eq(atividadeAplicada.escolaId, requireEscolaId()),
      eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
      eq(atividadeAplicada.id, id),
      eq(atividadeAplicada.modo, 'papel_foto'),
      comVinculoConfirmadoDoProfessor(this.banco, atividadeAplicada, disciplinaDoArtefato(this.banco, atividadeAplicada)),
    )
  }

  /**
   * A aplicação do papel no alcance, sem trava: é a leitura da lista, que serve a prova aberta e a encerrada. Traz as `questoes` do artefato (as linhas da folha: `jsonb_array_length`, como `minha-atividade.repository.ts`), lido com a escola e o ano da
   * aplicação, para a tela de leitura montar a geometria sem confiar no endereço.
   */
  async aplicacao(id: string): Promise<AplicacaoDaLista | undefined> {
    const [linha] = await this.banco
      .select({ ...COLUNAS_DA_APLICACAO, questoes: sql<number>`jsonb_array_length(${artefato.conteudo} -> 'questoes')`, discursivas: sql<number>`coalesce(jsonb_array_length(${artefato.conteudo} -> 'discursivas'), 0)` })
      .from(atividadeAplicada)
      .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
      .where(this.#aplicacaoNoAlcance(id))
    return linha
  }

  /**
   * A aplicação do papel no alcance, **travada em `for share` até o fim da transação** (a primeira trava da ordem da §7c, antes da folha): o encerrar a toma em `for update`, então uma escrita em curso e o encerrar esperam
   * um ao outro, e quem lê o estado depois da trava lê o definitivo.
   */
  async aplicacaoTravada(id: string): Promise<AplicacaoDoPapel | undefined> {
    const [linha] = await this.banco
      .select(COLUNAS_DA_APLICACAO)
      .from(atividadeAplicada)
      .where(this.#aplicacaoNoAlcance(id))
      .for('share', { of: atividadeAplicada })
    return linha
  }

  /**
   * O que o PDF imprime da aplicação: o título e o conteúdo do artefato, a turma e o dia. **O chamador já conferiu o alcance** (`aplicacao`), mas a consulta o repete, com a escola e o ano do contexto: a aplicação de outra escola não devolve nada.
   * Sem trava: o PDF só lê, e o artefato não muda depois de aplicado.
   */
  async prova(id: string): Promise<ProvaParaImprimir | undefined> {
    const [linha] = await this.banco
      .select({ titulo: artefato.titulo, conteudo: artefato.conteudo, turma: turma.nome, abreEm: atividadeAplicada.abreEm, mostrarRubrica: atividadeAplicada.mostrarRubrica, escritoAMao })
      .from(atividadeAplicada)
      .innerJoin(artefato, and(eq(artefato.escolaId, atividadeAplicada.escolaId), eq(artefato.anoLetivoId, atividadeAplicada.anoLetivoId), eq(artefato.id, atividadeAplicada.artefatoId)))
      .innerJoin(turma, and(eq(turma.escolaId, atividadeAplicada.escolaId), eq(turma.anoLetivoId, atividadeAplicada.anoLetivoId), eq(turma.id, atividadeAplicada.turmaId)))
      .leftJoin(artefatoDeOrigem, naOrigemDoArtefato)
      .where(this.#aplicacaoNoAlcance(id))
    return linha
  }

  /**
   * Os alunos com **folha ativa** na aplicação, em ordem alfabética (o desempate é o `alunoId`, como na lista), cada um com o código e a ordem do caderno da versão dele; com `alunoId`, só aquele. Quem tem folha ativa vale pela folha, e não pelo vínculo (o
   * transferido depois da prova ainda tem o caderno dele); quem não tem folha, de outra turma, de outra escola ou inexistente não aparece, e é o chamador que responde o mesmo `404` a todos. **A aplicação já deve estar no alcance**: aqui só entram escola e ano.
   */
  async alunosParaImprimir(aplicacaoId: string, alunoId?: string): Promise<AlunoParaImprimir[]> {
    const linhas = await this.banco
      .select({ alunoId: folhaResposta.alunoId, nome: usuario.nome, codigo: folhaResposta.codigo, ordem: versaoDaProva.ordem })
      .from(folhaResposta)
      .innerJoin(usuario, and(eq(usuario.escolaId, folhaResposta.escolaId), eq(usuario.id, folhaResposta.alunoId)))
      .innerJoin(
        versaoDaProva,
        and(
          eq(versaoDaProva.escolaId, folhaResposta.escolaId),
          eq(versaoDaProva.anoLetivoId, folhaResposta.anoLetivoId),
          eq(versaoDaProva.atividadeAplicadaId, folhaResposta.atividadeAplicadaId),
          eq(versaoDaProva.numero, folhaResposta.versao),
        ),
      )
      .where(
        and(
          eq(folhaResposta.escolaId, requireEscolaId()),
          eq(folhaResposta.anoLetivoId, requireAnoEmCurso()),
          eq(folhaResposta.atividadeAplicadaId, aplicacaoId),
          isNull(folhaResposta.substituidaEm),
          alunoId === undefined ? undefined : eq(folhaResposta.alunoId, alunoId),
        ),
      )
    return linhas.sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR') || a.alunoId.localeCompare(b.alunoId))
  }

  /**
   * Quem tem folha ativa na aplicação e, sem folha, os alunos da turma de agora, em ordem alfabética (o desempate é o `alunoId`). **Na segunda chamada, os sem folha são só os convocados** (`canTerAPrimeiraFolha`), e não a turma toda.
   * - **A turma vem de quem chama, e a aplicação já deve estar no alcance** (`aplicacao`): esta leitura prende escola e ano, mas não confere que a turma é a da aplicação nem que o professor é o dela; quem chama passa a turma lida da própria aplicação.
   * - **Quem tem folha aparece pela folha, e não pelo vínculo**: o transferido depois da prova e a conta desativada com folha ativa continuam na lista, com o código (não é falha do fim de vínculo, regra 20, item 18: a folha é da prova). Só o aluno sem folha
   *   precisa do vínculo `confirmado` na turma de agora e da conta ativa.
   * - A situação vem da tentativa: sem tentativa é `falta`; com resposta que veio da folha (`origem` `leitura` ou `conferida`), `lida`; senão `manual`, que é o lançamento à mão, inclusive o "Marcar presente" da prova sem objetiva, que não tem resposta. A resposta `manual` nasce com `registrada_por` (professor ou coordenação, a 0070): nada da lista vem de modelo de IA.
   *
   * Os dois lados são lidos em duas consultas, **os sem folha primeiro**: quem ganha a primeira folha entre elas aparece nas duas e fica com a folha, e ninguém some da lista.
   */
  async lista(aplicacaoId: string, turmaId: string): Promise<AlunoDaLista[]> {
    const semFolha = await this.banco
      .selectDistinct({ alunoId: vinculo.usuarioId, nome: usuario.nome })
      .from(vinculo)
      .innerJoin(usuario, and(eq(usuario.escolaId, vinculo.escolaId), eq(usuario.id, vinculo.usuarioId)))
      .where(
        and(
          eq(vinculo.escolaId, requireEscolaId()),
          eq(vinculo.anoLetivoId, requireAnoEmCurso()),
          eq(vinculo.turmaId, turmaId),
          eq(vinculo.papel, 'aluno'),
          eq(vinculo.estado, 'confirmado'),
          isNull(usuario.desativadoEm),
          canTerAPrimeiraFolha(aplicacaoId, vinculo.usuarioId),
        ),
      )
    const daFolha = sql<boolean>`exists (select 1 from ${respostaAtividade} where ${respostaAtividade.escolaId} = ${folhaResposta.escolaId} and ${respostaAtividade.anoLetivoId} = ${folhaResposta.anoLetivoId} and ${respostaAtividade.atividadeAplicadaId} = ${folhaResposta.atividadeAplicadaId} and ${respostaAtividade.alunoId} = ${folhaResposta.alunoId} and ${respostaAtividade.origem} <> 'manual')`
    const comFolha = await this.banco
      .select({ alunoId: folhaResposta.alunoId, nome: usuario.nome, codigo: folhaResposta.codigo, tentativaId: tentativaAtividade.id, daFolha })
      .from(folhaResposta)
      .innerJoin(usuario, and(eq(usuario.escolaId, folhaResposta.escolaId), eq(usuario.id, folhaResposta.alunoId)))
      .leftJoin(
        tentativaAtividade,
        and(
          eq(tentativaAtividade.escolaId, folhaResposta.escolaId),
          eq(tentativaAtividade.anoLetivoId, folhaResposta.anoLetivoId),
          eq(tentativaAtividade.atividadeAplicadaId, folhaResposta.atividadeAplicadaId),
          eq(tentativaAtividade.alunoId, folhaResposta.alunoId),
        ),
      )
      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), isNull(folhaResposta.substituidaEm)))
    const alunos = new Map<string, AlunoDaLista>(semFolha.map((aluno) => [aluno.alunoId, { alunoId: aluno.alunoId, nome: aluno.nome, situacao: 'sem_folha' }]))
    const comFolhaAtiva = new Set<string>()
    for (const aluno of comFolha) {
      // O índice parcial deixa uma folha ativa por aluno: duas é defeito, e a substituída que entrasse aqui trocaria o código dele pelo que não vale mais.
      if (comFolhaAtiva.has(aluno.alunoId)) throw new InvariantException('duas folhas ativas do mesmo aluno')
      comFolhaAtiva.add(aluno.alunoId)
      const situacao: SituacaoDaFolha = aluno.tentativaId === null ? 'falta' : aluno.daFolha ? 'lida' : 'manual'
      alunos.set(aluno.alunoId, { alunoId: aluno.alunoId, nome: aluno.nome, codigo: aluno.codigo, situacao })
    }
    return [...alunos.values()].sort(porNome)
  }

  /**
   * Se o aluno pode ganhar a **primeira** folha desta aplicação quanto à convocação: na primeira chamada, sempre, **se a aplicação está no contexto** (a turma é conferida à parte; fora do contexto da dona, escola ou ano trocados, a resposta é `false` nas duas chamadas); na segunda chamada, só se foi convocado. O chamador confere a turma de agora (`alunosDaTurmaEntre`) e chama esta com a aplicação já no alcance.
   */
  async canGanharAPrimeiraFolha(aplicacaoId: string, alunoId: string): Promise<boolean> {
    const { rows } = await this.banco.execute<{ pode: boolean }>(sql`select ${canTerAPrimeiraFolha(aplicacaoId, alunoId)} as pode`)
    return rows[0]?.pode === true
  }

  /**
   * **O chamador já conferiu o alcance** (`aplicacaoTravada`): aqui só entram escola e ano. Que o professor é o da turma e da disciplina, e que o aluno é da aplicação, é do service; quem reaproveitar este método (4.0, 5.0, 6.0) chama a aplicação primeiro.
   * A folha ativa do aluno, **travada em `for update`** (a segunda trava da ordem da §7c, depois da aplicação). A que uma escrita concorrente acabou de substituir deixa de casar e não volta: quem espera relê o resultado dela. */
  async folhaAtivaTravada(aplicacaoId: string, alunoId: string): Promise<FolhaAtiva | undefined> {
    const [linha] = await this.banco
      .select({ id: folhaResposta.id, versao: folhaResposta.versao, codigo: folhaResposta.codigo })
      .from(folhaResposta)
      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
      .for('update')
    return linha
  }

  /**
   * A folha **ativa** desta aplicação com este código, **travada em `for update`** (a segunda trava da ordem da §7c, depois da aplicação; a leitura da 5.0 e o lançamento à mão da 6.0). Escola e ano são os do contexto, a aplicação é a da rota e a folha
   * ativa é a que não foi substituída: o código de outra prova, de outra turma, de outra escola, o substituído e o inexistente não casam, e o chamador responde o mesmo `404` a todos. **A aplicação já deve estar no alcance** (`aplicacaoTravada`).
   * A folha que uma reimpressão acabou de substituir deixa de casar quando a trava vem, e a leitura do código antigo não grava.
   */
  async folhaDoCodigoTravada(aplicacaoId: string, codigo: string): Promise<FolhaDoCodigo | undefined> {
    const [linha] = await this.banco
      .select({ id: folhaResposta.id, alunoId: folhaResposta.alunoId, versao: folhaResposta.versao })
      .from(folhaResposta)
      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.codigo, codigo), isNull(folhaResposta.substituidaEm)))
      .for('update')
    return linha
  }

  /** A ordem do caderno de uma versão da aplicação (`jsonb`, no formato de `tentativa.ordem`): quem a lê é `readOrdem`. Só vai à conta da posição; nunca sai na resposta. */
  async ordemDaVersao(aplicacaoId: string, versao: number): Promise<unknown> {
    const [linha] = await this.banco
      .select({ ordem: versaoDaProva.ordem })
      .from(versaoDaProva)
      .where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId), eq(versaoDaProva.numero, versao)))
    return linha?.ordem
  }

  /** A folha ativa do aluno, sem trava: o que a escrita concorrente já confirmou. Como a travada, só prende escola e ano: o alcance da aplicação é de quem chama. */
  async folhaAtiva(aplicacaoId: string, alunoId: string): Promise<FolhaAtiva | undefined> {
    const [linha] = await this.banco
      .select({ id: folhaResposta.id, versao: folhaResposta.versao, codigo: folhaResposta.codigo })
      .from(folhaResposta)
      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.atividadeAplicadaId, aplicacaoId), eq(folhaResposta.alunoId, alunoId), isNull(folhaResposta.substituidaEm)))
    return linha
  }

  /** Marca a folha como substituída: o código dela deixa de valer. Só a ativa, e só desta escola e deste ano. */
  async substituir(folhaId: string): Promise<void> {
    await this.banco
      .update(folhaResposta)
      .set({ substituidaEm: sql`now()` })
      .where(and(eq(folhaResposta.escolaId, requireEscolaId()), eq(folhaResposta.anoLetivoId, requireAnoEmCurso()), eq(folhaResposta.id, folhaId), isNull(folhaResposta.substituidaEm)))
  }

  /**
   * A versão de menos folhas ativas (a substituída não conta), e a de menor número no empate: a do aluno que entrou depois. Com as versões em 8, 8, 7, 7, é a 3. A versão fixa ou o sorteio puro desequilibrariam a turma que o rodízio do
   * aplicar equilibrou.
   */
  async versaoComMenosFolhas(aplicacaoId: string): Promise<number> {
    const total = sql<number>`count(${folhaResposta.id})::int`
    const [linha] = await this.banco
      .select({ numero: versaoDaProva.numero })
      .from(versaoDaProva)
      .leftJoin(
        folhaResposta,
        and(
          eq(folhaResposta.escolaId, versaoDaProva.escolaId),
          eq(folhaResposta.anoLetivoId, versaoDaProva.anoLetivoId),
          eq(folhaResposta.atividadeAplicadaId, versaoDaProva.atividadeAplicadaId),
          eq(folhaResposta.versao, versaoDaProva.numero),
          isNull(folhaResposta.substituidaEm),
        ),
      )
      .where(and(eq(versaoDaProva.escolaId, requireEscolaId()), eq(versaoDaProva.anoLetivoId, requireAnoEmCurso()), eq(versaoDaProva.atividadeAplicadaId, aplicacaoId)))
      .groupBy(versaoDaProva.numero)
      .orderBy(asc(total), asc(versaoDaProva.numero))
      .limit(1)
    if (linha === undefined) throw new InvariantException('prova no papel sem versões')
    return linha.numero
  }

  /** Grava a folha nova do aluno, na versão dada, com o código dado (o aplicar e a reimpressão geram um novo a cada folha). **Só quando o aluno não tem folha ativa**: o índice parcial a recusa, e o `ON CONFLICT DO NOTHING` devolve `undefined` em vez de `23505`. */
  async saveSeNaoTemAtiva(aplicacaoId: string, alunoId: string, folha: { readonly versao: number; readonly codigo: string }): Promise<FolhaAtiva | undefined> {
    const [linha] = await this.banco
      .insert(folhaResposta)
      .values({ escolaId: requireEscolaId(), anoLetivoId: requireAnoEmCurso(), atividadeAplicadaId: aplicacaoId, alunoId, versao: folha.versao, codigo: folha.codigo })
      .onConflictDoNothing({ target: [folhaResposta.escolaId, folhaResposta.atividadeAplicadaId, folhaResposta.alunoId], where: sql`substituida_em is null` })
      .returning({ id: folhaResposta.id, versao: folhaResposta.versao, codigo: folhaResposta.codigo })
    return linha
  }
}
