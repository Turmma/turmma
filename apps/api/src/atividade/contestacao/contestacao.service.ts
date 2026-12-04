import { AuditoriaRecorder, DomainException, GabaritoRepository, gabaritoDoArtefato, gabaritoDoLote, gabaritoEfetivo, type Database } from '@educa/core'
import {
  ErrorCode,
  contestacaoRecusadaResponseSchema,
  conteudoDeAtividadeSchema,
  listaDeContestacoesResponseSchema,
  type ContestacaoDoAluno,
  type ContestacaoRecusadaResponse,
  type ContestarQuestaoRequest,
  type ListaDeContestacoesResponse,
  type RecusarContestacaoRequest,
} from '@educa/shared'
import { ultimaCorrecaoDaQuestao } from '../correcao/lote.js'
import { CorrecaoDoGabaritoRepository } from '../gabarito/gabarito.repository.js'
import { MinhaAtividadeRepository } from '../minha-atividade/minha-atividade.repository.js'
import { contestacaoParaOAluno } from './contestacao-do-aluno.js'
import { ContestacaoRepository, type ContestacaoDaTurmaLida } from './contestacao.repository.js'

const registro = new AuditoriaRecorder()

/** A contestação como a professora da turma a recebe (DTO explícito; regra 20, item 4): o aluno, a questão, a decisão e as datas, sem quem decidiu. */
const contestacaoParaAProfessora = (lida: ContestacaoDaTurmaLida) => ({
  id: lida.id,
  aluno: { id: lida.alunoId, nome: lida.nome },
  questao: lida.questao,
  alternativa: lida.alternativa,
  estado: lida.estado,
  justificativa: lida.justificativa,
  criadaEm: lida.criadaEm.toISOString(),
  decididaEm: lida.decididaEm?.toISOString() ?? null,
})

/**
 * A contestação de uma questão (correcao-e-atencao, 7.0 e 8.0; PRD, RF3, RF4 e seção 10.2; Tech Spec, seções 3, 4, 5.5 e 5.6; LGPD, art. 20): o aluno contesta uma questão do resultado aprovado, marcando a alternativa que acha certa, e o professor da turma as lê e recusa com justificativa. **Aceitar é corrigir o gabarito** (`CorrecaoDoGabaritoService`).
 * Sem IA e sem texto do aluno: nada daqui vai ao Tutor, ao Analista nem a indicador por aluno (regra 70, itens 4d e 7).
 */
export class ContestacaoService {
  constructor(private readonly banco: Database) {}

  /**
   * **Uma transação** (Tech Spec, seção 5.5), nesta ordem:
   *
   * 1. a aplicação travada em `for share`: a correção do gabarito, que a segura em `for update`, termina antes, e a leitura que vem depois já vê o que ela gravou; a contestação em curso faz a correção esperar, e ela a aceita;
   * 2. o **alcance antes de tudo**: o lote aprovado com a correção do aluno da sessão, numa turma dele (a de outra turma, de outra escola ou de outro ano, a do aluno transferido e a sem lote aprovado respondem `NAO_ENCONTRADO`);
   * 3. a questão da atividade e a alternativa diferente do gabarito **do lote que ele lê** (`ENTRADA_INVALIDA`);
   * 4. a contestação: nasce `aceita` se o gabarito que vale (`gabaritoEfetivo`) já é a alternativa marcada (o recorrigido ainda não aprovado), ligada à última correção que a deu e assinada por quem a fez; senão, `aberta`. A segunda da mesma questão é `JA_CONTESTADA`.
   */
  async contestar(atividadeAplicadaId: string, { questao, alternativa }: ContestarQuestaoRequest): Promise<ContestacaoDoAluno> {
    return this.banco.transaction(async (tx) => {
      const atividades = new MinhaAtividadeRepository(tx)
      // A trava vem antes de qualquer leitura do lote e do gabarito. Ela tem o mesmo alcance de `diagnostico`: fora dele, não trava nada, e é a leitura seguinte que responde.
      await atividades.lockParaGravar(atividadeAplicadaId)
      const diagnostico = await atividades.diagnostico(atividadeAplicadaId)
      if (diagnostico === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      const { questoes } = conteudoDeAtividadeSchema.parse(diagnostico.conteudo)
      const doLote = gabaritoDoLote(diagnostico.gabarito, gabaritoDoArtefato(questoes))[questao - 1]
      if (doLote === undefined || doLote === alternativa) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)

      // Se o gabarito que vale é o marcado, assina a correção que o deu. Sem correção da questão não há quem assine: nasce aberta.
      const registros = await new GabaritoRepository(tx).registrosDaAplicacao(atividadeAplicadaId)
      const vale = gabaritoEfetivo(gabaritoDoArtefato(questoes), registros)[questao - 1]
      const aceitaPela = vale === alternativa ? ultimaCorrecaoDaQuestao(registros, questao, alternativa) : undefined
      const gravada = await new ContestacaoRepository(tx).save({ atividadeAplicadaId, questao, alternativa, ...(aceitaPela === undefined ? {} : { aceitaPela }) })
      if (gravada === undefined) throw new DomainException(ErrorCode.JA_CONTESTADA)

      // Quem acabou de nascer não tem justificativa (ninguém recusou).
      return contestacaoParaOAluno({ questao, alternativa, justificativa: null, ...gravada }, doLote, vale)
    })
  }

  /** As contestações da aplicação, para a professora da turma. O alcance (a aplicação do `:id`) vem antes: fora dele, `NAO_ENCONTRADO`, e não uma lista vazia. */
  async list(atividadeAplicadaId: string): Promise<ListaDeContestacoesResponse> {
    const alvo = await new CorrecaoDoGabaritoRepository(this.banco).aplicacaoNoAlcance(atividadeAplicadaId)
    if (alvo === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const lidas = await new ContestacaoRepository(this.banco).daTurma(alvo.id)
    return listaDeContestacoesResponseSchema.parse({ atividadeAplicadaId: alvo.id, contestacoes: lidas.map(contestacaoParaAProfessora) })
  }

  /**
   * Recusar com justificativa (Tech Spec, seção 5.6). **Uma transação**: o alcance antes de tudo (fora dele, `NAO_ENCONTRADO`, também para a já decidida); o `update … where estado = 'aberta'`, sem o qual a resposta é `CONTESTACAO_JA_DECIDIDA` e nada muda; e a auditoria, **só com ids**. A justificativa não vai a log nem a auditoria.
   */
  async recusar(contestacaoId: string, { justificativa }: RecusarContestacaoRequest): Promise<ContestacaoRecusadaResponse> {
    return this.banco.transaction(async (tx) => {
      const contestacoes = new ContestacaoRepository(tx)
      const contestacao = await contestacoes.noAlcance(contestacaoId)
      if (contestacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      const recusa = await contestacoes.recusar(contestacao.id, justificativa)
      if (recusa === undefined) throw new DomainException(ErrorCode.CONTESTACAO_JA_DECIDIDA)
      await registro.save(tx, 'contestacao.recusada', { entidadeId: contestacao.id, depois: { atividadeAplicadaId: contestacao.atividadeAplicadaId, alunoId: contestacao.alunoId } })
      return contestacaoRecusadaResponseSchema.parse(contestacaoParaAProfessora({ ...contestacao, ...recusa }))
    })
  }
}
