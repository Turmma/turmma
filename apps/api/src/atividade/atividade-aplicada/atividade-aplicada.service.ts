import { DomainException, AuditoriaRecorder, encerrarProva, type Database } from '@educa/core'
import {
  ErrorCode,
  camposInvalidosDaProva,
  atividadeAplicadaResponseSchema,
  atividadeEncerradaResponseSchema,
  listaDeAtividadesAplicadasResponseSchema,
  type AtividadesAplicadasQuery,
  type AplicarAtividadeLido,
  type AtividadeAplicadaResponse,
  type AtividadeEncerradaResponse,
  type Embaralhar,
  type ListaDeAtividadesAplicadasResponse,
  type MudarJanelaRequest,
  type TempoAdicionalDoAluno,
} from '@educa/shared'
import { paginar } from '../../http/pagination.js'
import type { FuncaoSuspensionCheck } from '../../ia/funcao-suspension-check.js'
import { sorteadorDeProducao, type Sorteador } from '../minha-atividade/ordem-da-prova.js'
import { novoCodigoDaFolha } from '../prova-no-papel/codigo-da-folha.js'
import { distribuirEmRodizio, ordensDasVersoes, versoesDoPapel } from '../prova-no-papel/distribuicao.js'
import { AtividadeAplicadaRepository, type AplicacaoLida, type AplicacaoParaMudarAJanela, type ArtefatoParaAplicar } from './atividade-aplicada.repository.js'

const registro = new AuditoriaRecorder()

/**
 * As recusas de quem aplica, em um lugar só (o aplicar e a segunda chamada as usam): só atividade objetiva se aplica, e a versão adaptada só com a entrega dela `aprovada`. O gatilho do banco é a
 * segunda barreira da versão adaptada.
 */
export function conferirArtefatoParaAplicar(alvo: ArtefatoParaAplicar): void {
  if (alvo.tipo !== 'atividade_objetiva') throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
  if (alvo.versaoAdaptada && alvo.entregaEstado !== 'aprovada') throw new DomainException(ErrorCode.VERSAO_ADAPTADA_NAO_APROVADA)
}

/** A atividade aplicada como a tela a recebe (DTO explícito; regra 20, item 4): só contagem de participação, nenhum aluno. */
export function paraATela(lida: AplicacaoLida): unknown {
  return {
    id: lida.id,
    artefatoId: lida.artefatoId,
    turmaId: lida.turmaId,
    titulo: lida.titulo,
    avaliativa: lida.avaliativa,
    estado: lida.estado,
    questoes: lida.questoes,
    aplicadaEm: lida.aplicadaEm.toISOString(),
    encerradaEm: lida.encerradaEm?.toISOString() ?? null,
    janela: lida.abreEm === null || lida.fechaEm === null ? null : { abreEm: lida.abreEm.toISOString(), fechaEm: lida.fechaEm.toISOString() },
    duracaoMin: lida.duracaoMin,
    embaralhar: { questoes: lida.embaralharQuestoes, alternativas: lida.embaralharAlternativas },
    segundaChamadaDe: lida.segundaChamadaDe,
    modo: lida.modo,
    versoes: lida.versoes,
    comTempoAdicional: lida.comTempoAdicional,
    participacao: { alunos: lida.alunos, iniciaram: lida.iniciaram, enviaram: lida.enviaram },
    entrega: lida.entrega,
    gabaritoDesatualizado: lida.gabaritoDesatualizado,
    contestacoesAbertas: lida.contestacoesAbertas,
  }
}

/**
 * As versões do caderno e a folha de cada aluno dado (RF1 e RF18), na transação de quem aplica: o aplicar passa os alunos ativos da turma, e a segunda chamada no papel, só os convocados. As versões nascem antes das folhas: a folha aponta a versão por
 * chave composta. A distribuição é em rodízio sobre os alunos embaralhados (`distribuirEmRodizio`), e cada folha leva um código novo (`novoCodigoDaFolha`). **Que cada aluno é da turma é conferência de quem chama.**
 */
export async function prepararOPapel(
  aplicacoes: AtividadeAplicadaRepository,
  aplicacao: { readonly id: string; readonly alunoIds: readonly string[]; readonly questoes: number; readonly versoes: number; readonly embaralhar: Embaralhar },
  sortear: Sorteador,
): Promise<void> {
  await aplicacoes.saveVersoes(aplicacao.id, ordensDasVersoes(aplicacao.versoes, aplicacao.questoes, aplicacao.embaralhar, sortear))
  const folhas = distribuirEmRodizio(aplicacao.alunoIds, aplicacao.versoes, sortear).map((distribuido) => ({ ...distribuido, codigo: novoCodigoDaFolha() }))
  await aplicacoes.saveFolhas(aplicacao.id, folhas)
}

/**
 * A rubrica à vista e a correção cega, como a aplicação as grava. Só dizem respeito à discursiva: sem nenhuma, o pedido não as muda, e a aplicação fica com o padrão. No papel a correção cega fica `false`, porque o padrão do banco é `true`.
 */
function escolhasDaDiscursiva(pedido: AplicarAtividadeLido, comDiscursiva: boolean): { readonly mostrarRubrica?: boolean | undefined; readonly correcaoCega?: boolean | undefined } {
  const noPapel = pedido.modo === 'papel_foto'
  return {
    ...(comDiscursiva ? { mostrarRubrica: pedido.mostrarRubrica, correcaoCega: pedido.correcaoCega } : {}),
    ...(noPapel ? { correcaoCega: false } : {}),
  }
}

/**
 * A atividade aplicada (MVP, A3; regra 70, item 3): aplicar, listar e encerrar, da professora com vínculo confirmado
 * na turma e na disciplina do artefato. A de outra turma, de outra disciplina, de outra escola e a inexistente
 * respondem o mesmo `NAO_ENCONTRADO` (regra 10, item 6).
 *
 * - **Atividade com discursiva** (discursiva-e-redacao; RF7, RF13): o professor escolhe se o aluno lê a rubrica e se a correção é cega, os dois ligados por padrão. No papel (assistente-e-papel-na-discursiva, 5.0) a discursiva sai em folha à parte, com o nome nela: não há correção cega, o pedido que a liga é `ENTRADA_INVALIDA` e a aplicação grava `false`.
 * - **Aplicar é o ato humano que leva a saída da IA ao aluno**: fica com autor na linha e na auditoria
 *   (`atividade.aplicada`), na mesma transação. Só atividade objetiva se aplica, e a versão adaptada só com a entrega
 *   dela `aprovada`: o service recusa com erro tipado, e o gatilho do banco é a segunda barreira.
 * - **Encerrar corrige**, na mesma transação (`correcao_de_objetiva`; D33, D46): a conta é determinística, pelo
 *   gabarito, e o lote nasce `pendente`. Nada aqui aprova, e nada do resultado é visível ao aluno antes da aprovação.
 * - **Encerrar é idempotente** (regra 80, item 7): a aplicação fica travada até o commit, e quem chega depois encontra
 *   o lote vigente e não corrige de novo. Depois de o lote ser aprovado, nenhuma correção dele é inserida nem alterada.
 *   Só o lote rejeitado deixa corrigir de novo, num lote novo.
 * - **Função suspensa não corrige** (D60): a atividade encerra, as respostas ficam, e o lote não nasce. Com a função
 *   retomada, encerrar de novo corrige.
 * - **A prova online** (avaliacao-e-correcao, 1.0): aplicar leva a janela, a duração, o embaralhamento e o tempo adicional por aluno, e
 *   grava a aplicação, o `tempo_adicional` e a auditoria numa transação. O aluno do tempo adicional é da turma (aluno de outra turma, de
 *   outra escola ou inexistente respondem o mesmo `ENTRADA_INVALIDA`, sem gravar nada), e o tempo adicional cabe na janela. Mudar a janela
 *   (`mudarAJanela`) é parcial, com a aplicação travada e o estado relido, e só antes de alguém começar.
 * - **A prova no papel** (prova-no-papel, 2.0; RF1): com `modo = 'papel_foto'`, aplicar grava, **na mesma transação** da aplicação, as versões do caderno (1 a 4, cada uma com a ordem das questões e das alternativas, também sem embaralhar: a
 *   versão original) e **uma folha por aluno ativo da turma**, com a versão do rodízio e um código opaco novo. As ordens das versões são distintas entre si, e o pedido com mais versões que ordens possíveis é `ENTRADA_INVALIDA`. Nada fica gravado se qualquer folha falha. O dia e o horário mudam só enquanto ninguém tem tentativa (o feriado), e o tempo
 *   adicional e a duração não existem no papel (o tempo é o da sala).
 */
export class AtividadeAplicadaService {
  constructor(
    private readonly banco: Database,
    private readonly conferencia: FuncaoSuspensionCheck,
    /** O sorteio das versões e de quem recebe qual: o teste injeta a sequência que quer; em produção, `crypto.randomInt`. */
    private readonly sortear: Sorteador = sorteadorDeProducao,
  ) {}

  async aplicar(pedido: AplicarAtividadeLido): Promise<AtividadeAplicadaResponse> {
    const artefatoId = pedido.artefatoId.toLowerCase()
    const turmaId = pedido.turmaId.toLowerCase()
    const criada = await this.banco.transaction(async (tx) => {
      const aplicacoes = new AtividadeAplicadaRepository(tx)
      const alvo = await aplicacoes.artefatoParaAplicar(artefatoId)
      // O artefato fora do alcance e a turma sem vínculo na disciplina dele respondem igual: nenhum confirma o outro.
      if (alvo === undefined || !(await aplicacoes.canAplicarNaTurma(turmaId, alvo.disciplinaId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      conferirArtefatoParaAplicar(alvo)
      // No papel o nome do aluno está na folha: não há correção cega a ligar.
      if (pedido.modo === 'papel_foto' && pedido.correcaoCega === true) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
      // No papel, versões são cadernos diferentes: mais versões que ordens distintas (n! só com as questões embaralhadas) é a mesma prova repetida, e o pedido não passa (Tech Spec §4 e §5, passo 1). É a conferência compartilhada da tela, agora com as questões do artefato lido com escopo (nunca as do corpo); sem campo, porque a conta depende delas. Fora do papel a chamada repete a do contrato (o `superRefine` do corpo) e não recusa nada a mais: não tire uma das duas, ou a conta da tela e a da API divergem.
      if (camposInvalidosDaProva({ ...pedido, questoes: alvo.questoes }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
      // O aluno do tempo adicional é da turma: o de outra turma, de outra escola e o inexistente respondem igual, e nada se grava.
      await this.#conferirAlunosDaTurma(aplicacoes, turmaId, pedido.tempoAdicional)
      const escolhas = escolhasDaDiscursiva(pedido, alvo.discursivas > 0)
      const id = await aplicacoes.create({ turmaId, artefatoId, avaliativa: pedido.avaliativa, janela: pedido.janela, duracaoMin: pedido.duracaoMin, embaralhar: pedido.embaralhar, modo: pedido.modo, versoes: pedido.versoes, ...escolhas })
      await aplicacoes.saveTempoAdicional(id, pedido.tempoAdicional)
      if (pedido.modo === 'papel_foto') await prepararOPapel(aplicacoes, { id, alunoIds: await aplicacoes.alunosAtivosDaTurma(turmaId), questoes: alvo.questoes, versoes: versoesDoPapel(pedido.versoes), embaralhar: pedido.embaralhar }, this.sortear)
      // Só a contagem de quem tem tempo adicional: o percentual por aluno é adaptação, dado sensível, e não vai para a auditoria.
      await registro.save(tx, 'atividade.aplicada', {
        entidadeId: id,
        depois: { artefatoId, turmaId, avaliativa: pedido.avaliativa, versaoAdaptada: alvo.versaoAdaptada, comTempoAdicional: pedido.tempoAdicional.length, modo: pedido.modo, versoes: pedido.versoes ?? null },
      })
      const lida = await aplicacoes.porId(id)
      if (lida === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      return lida
    })
    return atividadeAplicadaResponseSchema.parse(paraATela(criada))
  }

  /**
   * `PATCH /v1/atividades-aplicadas/:id/janela` (RF2): muda a janela, a duração e o tempo adicional, **parcial**, antes do primeiro começo. Trava a aplicação (`for update`) e **relê o
   * estado depois da trava**: o `comecar` em andamento (que a toma em `for share`) termina antes, e a mudança recebe `PROVA_JA_COMECOU`; a outra mudança de janela em andamento termina
   * antes, e esta confere o conjunto de novo contra o que ela gravou. O que não veio no corpo vale o que está gravado, e o conjunto inteiro passa pela mesma conferência do aplicar.
   * Depois do começo o professor só estende.
   */
  async mudarAJanela(id: string, pedido: MudarJanelaRequest): Promise<AtividadeAplicadaResponse> {
    const mudada = await this.banco.transaction(async (tx) => {
      const aplicacoes = new AtividadeAplicadaRepository(tx)
      const travada = await this.#lockAntesDoComeco(aplicacoes, id)
      const antesDoTempoAdicional = await aplicacoes.tempoAdicionalDaAplicacao(id)
      const { janela, duracaoMin, tempoAdicional } = this.#provaDepoisDaMudanca(travada, pedido, antesDoTempoAdicional)
      if (pedido.tempoAdicional !== undefined) {
        await this.#conferirAlunosDaTurma(aplicacoes, travada.turmaId, pedido.tempoAdicional)
        await aplicacoes.trocarTempoAdicional(id, pedido.tempoAdicional)
      }
      await aplicacoes.saveJanela(id, { janela, duracaoMin })
      await registro.save(tx, 'atividade.janela_alterada', {
        entidadeId: id,
        antes: { janela: travada.janela ?? null, duracaoMin: travada.duracaoMin ?? null, comTempoAdicional: antesDoTempoAdicional.length },
        depois: { janela: janela ?? null, duracaoMin: duracaoMin ?? null, comTempoAdicional: tempoAdicional.length },
      })
      const depois = await aplicacoes.porId(id)
      if (depois === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      return depois
    })
    return atividadeAplicadaResponseSchema.parse(paraATela(mudada))
  }

  /**
   * A prova como ficará: o que não veio no corpo vale o que está gravado (o embaralhamento não muda por aqui), e o conjunto inteiro passa pela conferência única do aplicar.
   * Não fecha: `ENTRADA_INVALIDA`, sem dizer o campo.
   */
  #provaDepoisDaMudanca(travada: AplicacaoParaMudarAJanela, pedido: MudarJanelaRequest, tempoAdicionalAtual: readonly TempoAdicionalDoAluno[]) {
    const janela = pedido.janela ?? travada.janela
    const duracaoMin = pedido.duracaoMin ?? travada.duracaoMin
    const tempoAdicional = pedido.tempoAdicional ?? tempoAdicionalAtual
    // No papel a duração e o tempo adicional não existem: o pedido que os traz fecha em `ENTRADA_INVALIDA`, como o aplicar.
    if (camposInvalidosDaProva({ avaliativa: travada.avaliativa, janela, duracaoMin, embaralhar: travada.embaralhar, tempoAdicional, modo: travada.modo, versoes: travada.versoes }).length > 0) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
    return { janela, duracaoMin, tempoAdicional }
  }

  /** A aplicação do professor, travada, aberta e **sem tentativa**: lida depois da trava, é o que decide se a janela ainda pode mudar. */
  async #lockAntesDoComeco(aplicacoes: AtividadeAplicadaRepository, id: string): Promise<AplicacaoParaMudarAJanela> {
    const travada = await aplicacoes.lockParaMudarAJanela(id)
    if (travada === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    if (travada.estado !== 'aberta') throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
    if (await aplicacoes.existeTentativa(id)) throw new DomainException(ErrorCode.PROVA_JA_COMECOU)
    return travada
  }

  /** Todo aluno da lista é aluno confirmado da turma da aplicação; senão `ENTRADA_INVALIDA`, o mesmo para o de outra turma, de outra escola e o inexistente. */
  async #conferirAlunosDaTurma(aplicacoes: AtividadeAplicadaRepository, turmaId: string, lista: readonly TempoAdicionalDoAluno[]): Promise<void> {
    if (lista.length === 0) return
    const ids = lista.map((item) => item.alunoId.toLowerCase())
    const daTurma = await aplicacoes.alunosDaTurmaEntre(turmaId, ids)
    if (ids.some((alunoId) => !daTurma.has(alunoId))) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
  }

  async list(consulta: AtividadesAplicadasQuery): Promise<ListaDeAtividadesAplicadasResponse> {
    const linhas = await new AtividadeAplicadaRepository(this.banco).list({ ...consulta, turmaId: consulta.turmaId.toLowerCase() })
    const { itens, proxima } = paginar(linhas, consulta.limite)
    return listaDeAtividadesAplicadasResponseSchema.parse({ itens: itens.map(paraATela), ...(proxima === undefined ? {} : { proxima }) })
  }

  /**
   * Encerrar é da professora com a aplicação no alcance dela (`lock`), e o resto é o **miolo do `core`**, o mesmo que a rotina da prova vencida usa (`encerrarProva`; Tech Spec §5.5 e §5.6, "Onde mora o miolo"):
   * encerra, grava a vencida (`enviada_em` = limite) e corrige, na mesma transação.
   */
  async encerrar(id: string): Promise<AtividadeEncerradaResponse> {
    const encerrada = await this.banco.transaction(async (tx) => {
      const aplicacoes = new AtividadeAplicadaRepository(tx)
      const travada = await aplicacoes.lock(id)
      if (travada === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      await encerrarProva(tx, travada, () => this.conferencia.estaSuspensa('correcao_de_objetiva'))
      const lida = await aplicacoes.porId(id)
      if (lida === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      return lida
    })
    // A correção é uma conta, feita na transação: não há execução de agente a consultar.
    return atividadeEncerradaResponseSchema.parse({ atividade: paraATela(encerrada), execucaoId: null })
  }

}
