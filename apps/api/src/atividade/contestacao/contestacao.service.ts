import { DomainException, GabaritoRepository, gabaritoDoArtefato, gabaritoDoLote, gabaritoEfetivo, type Database } from '@educa/core'
import { ErrorCode, contestacaoDoAlunoSchema, conteudoDeAtividadeSchema, type ContestacaoDoAluno, type ContestarQuestaoRequest } from '@educa/shared'
import { ultimaCorrecaoDaQuestao } from '../correcao/lote.js'
import { MinhaAtividadeRepository } from '../minha-atividade/minha-atividade.repository.js'
import { ContestacaoRepository, type ContestacaoGravada } from './contestacao.repository.js'

/** A resposta de quem acabou de nascer: sem justificativa (ninguém recusou) e sem quem decidiu. A aceita ainda não está no lote vigente, cujo gabarito difere do que o aluno marcou: `aceita_esperando`. */
function contestacaoRecemGravada(questao: number, alternativa: number, gravada: ContestacaoGravada): ContestacaoDoAluno {
  return contestacaoDoAlunoSchema.parse({
    questao,
    alternativa,
    estado: gravada.estado,
    situacao: gravada.estado === 'aceita' ? 'aceita_esperando' : 'aberta',
    justificativa: null,
    criadaEm: gravada.criadaEm.toISOString(),
    decididaEm: gravada.decididaEm?.toISOString() ?? null,
  })
}

/**
 * O aluno contesta uma questão do resultado aprovado, marcando a alternativa que acha certa (correcao-e-atencao, 7.0; PRD, RF3 e seção 10.2; Tech Spec, seções 3, 4 e 5.5; LGPD, art. 20). Sem IA e sem texto do aluno: nada daqui vai ao Tutor, ao Analista nem
 * a indicador por aluno (regra 70, itens 4d e 7).
 */
export class ContestacaoService {
  constructor(private readonly banco: Database) {}

  /**
   * **Uma transação** (Tech Spec, seção 5.5), nesta ordem:
   *
   * 1. a aplicação travada em `for share`: a correção do gabarito, que a segura em `for update`, termina antes, e a leitura que vem depois já vê o que ela gravou; a contestação em curso faz a correção esperar, e ela a aceita;
   * 2. o **alcance antes de tudo**: o lote aprovado com a correção do aluno da sessão, numa turma dele (a de outra turma, de outra escola ou de outro ano, a do aluno transferido e a sem lote aprovado respondem `NAO_ENCONTRADO`);
   * 3. a questão da atividade e a alternativa diferente do gabarito **do lote que ele lê** (`ENTRADA_INVALIDA`);
   * 4. a contestação: nasce `aceita` se a última correção do gabarito da questão já deu a alternativa marcada (o recorrigido ainda não aprovado), assinada por quem a fez; senão, `aberta`. A segunda da mesma questão é `JA_CONTESTADA`.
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

      return contestacaoRecemGravada(questao, alternativa, gravada)
    })
  }
}
