import { artefato, atividadeAplicada, entrega, gabaritoCorrigido, requireAnoEmCurso, requireEscolaId, material, requestSessao, usuario, type Database, type DatabaseTransaction } from '@educa/core'
import { InvariantException, MAXIMO_DE_VERSOES_NO_ARTEFATO, type ArtefatosQuery, type ConteudoDoArtefato, type FonteDoArtefato, type EstadoDeAtividadeAplicada, type EstadoDeEntrega, type TipoDeArtefato } from '@educa/shared'
import { and, asc, desc, eq, exists, inArray, lt, ne, not, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { comVinculoConfirmadoDoProfessor, disciplinaDoArtefato } from '../assistente/turma-do-professor.repository.js'
import { proprioOuComLicencaVigente } from '../material/material.repository.js'

/** Um artefato como o repository o devolve: o `conteudo` é `jsonb`, e o service o valida antes de usar. */
export interface ArtefatoLido {
  readonly id: string
  readonly tipo: TipoDeArtefato
  readonly titulo: string
  readonly turmaId: string
  readonly disciplinaId: string
  readonly origemId: string | null
  readonly conteudo: unknown
  readonly criadoEm: Date
  /** A entrega da versão adaptada; nula no artefato original. */
  readonly entregaId: string | null
  readonly entregaEstado: EstadoDeEntrega | null
  readonly entregaDecididaEm: Date | null
  /** Nenhum modelo escreveu o artefato: o gravado sem execução, ou a versão adaptada de um assim (discursiva-e-redacao). */
  readonly escritoAMao: boolean
}

/** O artefato que o professor quer mudar (a habilidade de uma questão, ou as discursivas), **travado** (`for update`) até o fim da transação: só o que a mudança precisa. */
export interface ArtefatoParaTrocar {
  readonly id: string
  readonly tipo: TipoDeArtefato
  readonly origemId: string | null
  readonly conteudo: unknown
}

export interface AplicacaoLida {
  readonly id: string
  readonly turmaId: string
  readonly estado: EstadoDeAtividadeAplicada
  readonly aplicadaEm: Date
}

/** Uma correção do gabarito do artefato original, como a visualização a lê: o autor só pelo nome (nulo se foi eliminado da escola) e a data. */
export interface CorrecaoDoGabaritoLida {
  readonly questao: number
  readonly anterior: number
  readonly alternativa: number
  readonly corrigidoPorNome: string | null
  readonly corrigidoEm: Date
}

export interface NovoArtefato {
  readonly turmaId: string
  readonly disciplinaId: string
  readonly conteudo: ConteudoDoArtefato
  /** A execução que produziu o artefato; ausente no que o professor escreveu à mão. */
  readonly execucaoId?: string
  /** Só na versão adaptada: o artefato de que ela saiu, da mesma turma. */
  readonly origemId?: string
}

/** O artefato de que a versão adaptada saiu: é dele que se sabe se um modelo escreveu o texto dela. */
export const artefatoDeOrigem = alias(artefato, 'artefato_de_origem')

/** A junção do artefato com a origem dele (`leftJoin`): a origem é da mesma escola e do mesmo ano. */
export const naOrigemDoArtefato = and(eq(artefatoDeOrigem.escolaId, artefato.escolaId), eq(artefatoDeOrigem.anoLetivoId, artefato.anoLetivoId), eq(artefatoDeOrigem.id, artefato.origemId))

/** Nenhum modelo escreveu o artefato: o sem execução e, na versão adaptada, o de origem sem execução. Pede a junção de `naOrigemDoArtefato`. É o que tira o aviso de IA dos PDFs. */
export const escritoAMao = sql<boolean>`case when ${artefato.origemId} is null then ${artefato.execucaoId} is null else ${artefatoDeOrigem.execucaoId} is null end`

const colunas = {
  id: artefato.id,
  tipo: artefato.tipo,
  titulo: artefato.titulo,
  turmaId: artefato.turmaId,
  disciplinaId: artefato.disciplinaId,
  origemId: artefato.origemId,
  conteudo: artefato.conteudo,
  criadoEm: artefato.criadoEm,
  entregaId: entrega.id,
  entregaEstado: entrega.estado,
  entregaDecididaEm: entrega.decididaEm,
  escritoAMao,
}

/**
 * Os artefatos da escola e do ano letivo do contexto que o professor do contexto alcança: os das turmas em que ele tem
 * vínculo `confirmado` **na disciplina do artefato** (`turma_vinculada`; regra 10, itens 3 e 4). **A turma e a
 * disciplina que autorizam são as do próprio artefato**, lidas do banco, nunca as que o cliente mandou: a professora de
 * outra disciplina da mesma turma não o alcança. Coordenação e aluno não têm vínculo de professor: nada é achado.
 *
 * O artefato tem o gabarito: nenhum método daqui serve ao aluno, que recebe a prova pela atividade aplicada.
 */
export class ArtefatoRepository {
  constructor(private readonly banco: Database | DatabaseTransaction) {}

  #noAlcance(): SQL | undefined {
    return and(
      eq(artefato.escolaId, requireEscolaId()),
      eq(artefato.anoLetivoId, requireAnoEmCurso()),
      comVinculoConfirmadoDoProfessor(this.banco, { escolaId: artefato.escolaId, anoLetivoId: artefato.anoLetivoId, turmaId: artefato.turmaId }, artefato.disciplinaId),
    )
  }

  #lidos(condicao: SQL | undefined) {
    return this.banco
      .select(colunas)
      .from(artefato)
      .leftJoin(entrega, and(eq(entrega.escolaId, artefato.escolaId), eq(entrega.anoLetivoId, artefato.anoLetivoId), eq(entrega.artefatoId, artefato.id)))
      .leftJoin(artefatoDeOrigem, naOrigemDoArtefato)
      .where(and(this.#noAlcance(), condicao))
  }

  /** O artefato com esse id, se está no alcance. O de outra escola, de outro ano, de outra turma ou inexistente não é achado. */
  async porId(id: string): Promise<ArtefatoLido | undefined> {
    const [linha] = await this.#lidos(eq(artefato.id, id))
    return linha
  }

  /**
   * Quais destes artefatos o professor do contexto alcança hoje: o alcance de `porId`, para vários de uma vez, sem o
   * conteúdo. A chamada leva no máximo a página de mensagens (100 ids). Sem a escola na estatística, o plano varre os
   * vínculos confirmados dela para cada artefato: 17,8 ms com 100 ids, 2.480 vínculos e 12 mil artefatos, contra 0,4 ms com
   * estatística (`infra-guardian`, 4.0, rodada 1).
   */
  async alcancados(ids: readonly string[]): Promise<ReadonlySet<string>> {
    const linhas = await this.banco
      .select({ id: artefato.id })
      .from(artefato)
      .where(and(this.#noAlcance(), inArray(artefato.id, [...ids])))
    return new Set(linhas.map((linha) => linha.id))
  }

  /**
   * O mesmo artefato de `porId`, **travado até o fim da transação** (`for update`; classificacao-bncc, 11.0; Tech Spec, seção 5, "Troca"): é a trava que a troca da habilidade, a aplicação e a conclusão da adaptação tomam primeiro, e
   * por isso a leitura que vem depois dela vale (P6, P7, P8). A adaptação a toma para ler o original que vai conferir e para criar a versão sem uma troca no meio.
   *
   * **Não exige o dono (`criado_por`), de propósito**: quem a chama (aplicar, concluir a adaptação) já tem o próprio escopo de vínculo na turma e na disciplina, e `#noAlcance` mantém escola, ano e vínculo. Só a troca é do dono do artefato
   * (`lockParaTrocar`): a diferença é de regra, não esquecimento: igualar uma à outra abriria a troca ao colega da mesma turma, ou fecharia a aplicação e a adaptação a quem tem o vínculo e não é o dono.
   */
  async porIdTravado(id: string): Promise<ArtefatoLido | undefined> {
    const [linha] = await this.#lidos(eq(artefato.id, id)).for('update', { of: artefato })
    return linha
  }

  /**
   * O artefato **do professor da sessão** que a troca da habilidade vai mudar, travado (`for update`): só o dono (`criado_por`), com vínculo confirmado nesta turma e nesta disciplina no ano em curso (a mesma regra de
   * `SecoesRepository.recorteDoArtefato`, que lê o recorte). O de um colega da mesma turma, de outra escola, de outro ano e o inexistente não são achados, e a resposta é a mesma (regra 10, item 6).
   * É a única das travas do artefato que exige o dono: `porIdTravado` e `artefatoParaAplicar` travam pelo vínculo, sem `criado_por`, de propósito (aplicar e adaptar não são só do dono).
   */
  async lockParaTrocar(id: string): Promise<ArtefatoParaTrocar | undefined> {
    const [linha] = await this.banco
      .select({ id: artefato.id, tipo: artefato.tipo, origemId: artefato.origemId, conteudo: artefato.conteudo })
      .from(artefato)
      .where(and(this.#noAlcance(), eq(artefato.id, id), eq(artefato.criadoPor, requestSessao().usuarioId)))
      .for('update', { of: artefato })
    return linha
  }

  /** O artefato já foi aplicado a alguma turma, ou já tem versão adaptada? Qualquer aplicação (aberta ou encerrada) e qualquer versão (pendente, aprovada ou rejeitada) contam. Só se chama com o artefato já travado. */
  async hasAplicacaoOuVersao(id: string): Promise<boolean> {
    const escolaId = requireEscolaId()
    const anoLetivoId = requireAnoEmCurso()
    const [aplicada] = await this.banco
      .select({ um: atividadeAplicada.id })
      .from(atividadeAplicada)
      .where(and(eq(atividadeAplicada.escolaId, escolaId), eq(atividadeAplicada.anoLetivoId, anoLetivoId), eq(atividadeAplicada.artefatoId, id)))
      .limit(1)
    if (aplicada !== undefined) return true
    const [versao] = await this.banco
      .select({ um: artefato.id })
      .from(artefato)
      .where(and(eq(artefato.escolaId, escolaId), eq(artefato.anoLetivoId, anoLetivoId), eq(artefato.origemId, id)))
      .limit(1)
    return versao !== undefined
  }

  /** Grava o conteúdo que a troca montou, com o artefato já travado. O título, a coluna e o resto não mudam. */
  async saveConteudo(id: string, conteudo: ConteudoDoArtefato): Promise<void> {
    await this.banco
      .update(artefato)
      .set({ conteudo, atualizadoEm: sql`now()` })
      .where(and(eq(artefato.escolaId, requireEscolaId()), eq(artefato.anoLetivoId, requireAnoEmCurso()), eq(artefato.id, id)))
  }

  /**
   * Uma página dos artefatos no alcance, **do mais novo para o mais antigo** (o id é `uuidv7`), originais e versões
   * adaptadas, com uma linha a mais que diz se há próxima. `turmaId` só restringe: a turma de outro professor não acha nada.
   */
  list({ pagina, limite, turmaId }: ArtefatosQuery): Promise<ArtefatoLido[]> {
    return this.#lidos(and(turmaId === undefined ? undefined : eq(artefato.turmaId, turmaId), pagina === undefined ? undefined : lt(artefato.id, pagina)))
      .orderBy(desc(artefato.id))
      .limit(limite + 1)
  }

  /**
   * As correções do gabarito do artefato **original** (`originalId`: o id do original, ou o `origemId` da versão adaptada), da mais antiga para a mais nova, com o nome de quem corrigiu (correcao-e-atencao, 9.0; Tech Spec, seção 5.7).
   * Escola e ano são os do contexto: o id de outra escola não acha nada. **Só se chama depois do `porId`**, como `fontesDosMateriais`: o alcance do professor (turma e disciplina) já foi conferido sobre o artefato, e o nome do autor
   * só sai para quem alcança o artefato. A tabela cresce por correção de professor, e o índice `gabarito_corrigido_questao_idx` começa por escola e artefato.
   */
  correcoesDoGabarito(originalId: string): Promise<CorrecaoDoGabaritoLida[]> {
    return this.banco
      .select({ questao: gabaritoCorrigido.questao, anterior: gabaritoCorrigido.anterior, alternativa: gabaritoCorrigido.alternativa, corrigidoPorNome: usuario.nome, corrigidoEm: gabaritoCorrigido.corrigidoEm })
      .from(gabaritoCorrigido)
      .leftJoin(usuario, and(eq(usuario.escolaId, gabaritoCorrigido.escolaId), eq(usuario.id, gabaritoCorrigido.corrigidoPor)))
      .where(and(eq(gabaritoCorrigido.escolaId, requireEscolaId()), eq(gabaritoCorrigido.anoLetivoId, requireAnoEmCurso()), eq(gabaritoCorrigido.artefatoId, originalId)))
      .orderBy(asc(gabaritoCorrigido.id))
  }

  /** As versões adaptadas que saíram do artefato, da mais nova para a mais antiga, até o teto da resposta. */
  versoesAdaptadas(origemId: string): Promise<ArtefatoLido[]> {
    return this.#lidos(eq(artefato.origemId, origemId)).orderBy(desc(artefato.id)).limit(MAXIMO_DE_VERSOES_NO_ARTEFATO)
  }

  /**
   * Onde o artefato foi aplicado, da aplicação mais nova para a mais antiga, até o teto da resposta. Só as aplicações em
   * turma em que o professor tem vínculo na disciplina do artefato: a aplicação pode ser em outra turma do mesmo ano.
   */
  aplicacoes(artefatoId: string): Promise<AplicacaoLida[]> {
    return this.banco
      .select({ id: atividadeAplicada.id, turmaId: atividadeAplicada.turmaId, estado: atividadeAplicada.estado, aplicadaEm: atividadeAplicada.aplicadaEm })
      .from(atividadeAplicada)
      .where(
        and(
          eq(atividadeAplicada.escolaId, requireEscolaId()),
          eq(atividadeAplicada.anoLetivoId, requireAnoEmCurso()),
          eq(atividadeAplicada.artefatoId, artefatoId),
          comVinculoConfirmadoDoProfessor(
            this.banco,
            { escolaId: atividadeAplicada.escolaId, anoLetivoId: atividadeAplicada.anoLetivoId, turmaId: atividadeAplicada.turmaId },
            disciplinaDoArtefato(this.banco, { escolaId: atividadeAplicada.escolaId, anoLetivoId: atividadeAplicada.anoLetivoId, artefatoId: atividadeAplicada.artefatoId }),
          ),
        ),
      )
      .orderBy(desc(atividadeAplicada.id))
      .limit(MAXIMO_DE_VERSOES_NO_ARTEFATO)
  }

  /**
   * O título e a edição dos materiais que o artefato cita, e se a edição foi substituída, para as `fontes` e a linha
   * "Fonte" do PDF. Inclui o material excluído e o substituído: a linha dele fica justamente porque artefatos já o citam, e
   * a licença vencida não o tira daqui (a citação continua valendo). O id vem do `jsonb`, sem FK: só os da escola do
   * contexto são achados. Fica fora do mapa o material cuja linha o expurgo apagou (o service o trata como "material da
   * escola") e o id de outra escola, que nunca é achado.
   *
   * **Só se chama depois do `porId`**: o filtro é a escola, e a disciplina e a turma do vínculo já foram conferidas ali, sobre o
   * artefato. Chamado sozinho, com ids que não saíram de um artefato alcançado, serviria para ler o título de qualquer
   * material da escola.
   */
  async fontesDosMateriais(ids: readonly string[]): Promise<Map<string, Omit<FonteDoArtefato, 'materialId'>>> {
    if (ids.length === 0) return new Map()
    const linhas = await this.banco
      .select({ id: material.id, titulo: material.titulo, edicao: material.edicao, substituido: sql<boolean>`${material.substituidoPor} is not null` })
      .from(material)
      .where(and(eq(material.escolaId, requireEscolaId()), inArray(material.id, [...ids])))
    return new Map(linhas.map((linha) => [linha.id, { titulo: linha.titulo, edicao: linha.edicao, substituido: linha.substituido }]))
  }

  /**
   * O que impede de adaptar o artefato que cita estes materiais (RF7, RF11, D5): `licencaVencida` se algum é de terceiro e a licença não vale `hoje` (venceu ou ainda não começou); `substituido`
   * se algum teve a edição substituída, ou já não tem linha (o expurgo só apaga a edição substituída). Material excluído pela coordenação não entra aqui: a decisão é só sobre licença e edição.
   * Mesmo escopo e mesma regra de `fontesDosMateriais`: **só se chama depois do `porId`**, com os ids do conteúdo do artefato alcançado.
   */
  async materiaisForaDoUso(ids: readonly string[], hoje: string): Promise<{ licencaVencida: boolean; substituido: boolean }> {
    if (ids.length === 0) return { licencaVencida: false, substituido: false }
    const linhas = await this.banco
      .select({ id: material.id, substituido: sql<boolean>`${material.substituidoPor} is not null`, emUso: sql<boolean>`coalesce(${proprioOuComLicencaVigente(this.banco, hoje)}, true)` })
      .from(material)
      .where(and(eq(material.escolaId, requireEscolaId()), inArray(material.id, [...ids])))
    return { licencaVencida: linhas.some((linha) => !linha.emUso), substituido: linhas.length < new Set(ids).size || linhas.some((linha) => linha.substituido) }
  }

  /**
   * Troca o título, na coluna e dentro do `conteudo`, **no mesmo comando**: as duas cópias nunca divergem. Só o título
   * muda; as questões, o gabarito e as citações ficam como foram gravados.
   *
   * **A versão adaptada com a entrega já decidida não muda**: a condição vai no mesmo `update`, para a decisão que chega
   * junto com o renomear não deixar passar um título que a professora não viu ao decidir (regra 80, item 7). Diz se
   * renomeou; `false` é o artefato fora do alcance, ou a versão já decidida, e quem chama separa os dois.
   */
  async renomear(id: string, titulo: string): Promise<boolean> {
    const jaDecidida = this.banco
      .select({ um: entrega.id })
      .from(entrega)
      .where(and(eq(entrega.escolaId, artefato.escolaId), eq(entrega.anoLetivoId, artefato.anoLetivoId), eq(entrega.artefatoId, artefato.id), ne(entrega.estado, 'pendente')))
    const renomeados = await this.banco
      .update(artefato)
      .set({ titulo, conteudo: sql`jsonb_set(${artefato.conteudo}, '{titulo}', to_jsonb(${titulo}::text))`, atualizadoEm: sql`now()` })
      .where(and(this.#noAlcance(), eq(artefato.id, id), not(exists(jaDecidida))))
      .returning({ id: artefato.id })
    return renomeados.length > 0
  }

  /**
   * Grava o artefato que uma execução produziu, ou o que o professor escreveu à mão (sem `execucaoId`), na escola e no ano do contexto, com quem pediu como autor. O tipo e o
   * título saem do conteúdo já validado. O índice único `(escola_id, execucao_id)` faz a execução repetida não criar dois.
   */
  async create(novo: NovoArtefato): Promise<string> {
    const [criado] = await this.banco.insert(artefato).values(this.#linha(novo)).returning({ id: artefato.id })
    if (criado === undefined) throw new InvariantException('artefato não criado')
    return criado.id
  }

  /**
   * Grava o artefato que o professor escreveu à mão, com a chave do pedido. Com a chave já usada na escola, não grava e devolve `undefined`: o índice único decide, sem "verifica e depois grava" (regra 80, item 7).
   */
  async createComChave(novo: NovoArtefato, chaveEnvio: string): Promise<string | undefined> {
    const [criado] = await this.banco
      .insert(artefato)
      .values({ ...this.#linha(novo), chaveEnvio })
      .onConflictDoNothing({ target: [artefato.escolaId, artefato.chaveEnvio], where: sql`${artefato.chaveEnvio} is not null` })
      .returning({ id: artefato.id })
    return criado?.id
  }

  /** O artefato desta chave, **se foi esta pessoa que o escreveu** e ele está no alcance. A chave de um colega não é achada (regra 10, itens 4 e 6). */
  async porChaveDeEnvio(chaveEnvio: string): Promise<{ id: string } | undefined> {
    const [linha] = await this.banco
      .select({ id: artefato.id })
      .from(artefato)
      .where(and(this.#noAlcance(), eq(artefato.chaveEnvio, chaveEnvio), eq(artefato.criadoPor, requestSessao().usuarioId)))
    return linha
  }

  /** As colunas que todo artefato novo leva: a escola, o ano e o autor são os do contexto. */
  #linha(novo: NovoArtefato) {
    return {
      escolaId: requireEscolaId(),
      anoLetivoId: requireAnoEmCurso(),
      turmaId: novo.turmaId,
      disciplinaId: novo.disciplinaId,
      tipo: novo.conteudo.tipo,
      titulo: novo.conteudo.titulo,
      conteudo: novo.conteudo,
      origemId: novo.origemId ?? null,
      execucaoId: novo.execucaoId ?? null,
      criadoPor: requestSessao().usuarioId,
    }
  }
}
