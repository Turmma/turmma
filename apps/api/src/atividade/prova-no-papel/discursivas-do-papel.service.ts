import { DomainException, type Database, type DatabaseTransaction } from '@educa/core'
import {
  conteudoDeAtividadeSchema,
  correcaoDaDiscursivaNoPapelSchema,
  discursivasDoAlunoNoPapelResponseSchema,
  ErrorCode,
  InvariantException,
  type CorrecaoDaDiscursivaNoPapel,
  type DiscursivasDoAlunoNoPapelResponse,
  type LancarDiscursivaRequest,
} from '@educa/shared'
import { CorrecaoDiscursivaRepository, type AplicacaoParaCorrigir, type CorrecaoLida } from '../discursiva/correcao-discursiva.repository.js'
import { corrigirDiscursiva, questaoParaCorrigir } from '../discursiva/correcao-discursiva.service.js'
import { RespostasDoPapelRepository } from './respostas-do-papel.repository.js'

/** O lançamento como a tela o lê: o nível de cada critério (nulo na em branco), a devolutiva, a versão e se o lote que a leva já foi aprovado. */
function lancamentoDaTela({ niveis, devolutiva, versao, aprovadaEm }: CorrecaoLida): CorrecaoDaDiscursivaNoPapel {
  return { niveis, devolutiva, versao, aprovada: aprovadaEm !== null }
}

/**
 * Só a prova **no papel** tem lançamento, e só o aluno **do lote** dela: o que tem a tentativa nesta aplicação (a folha lida, o lançamento à mão ou o "Marcar presente"). Vale a tentativa, e não o vínculo de hoje: o transferido depois da prova
 * segue no lote. A online, quem faltou, o aluno de outra aplicação ou de outra escola e o inexistente respondem o mesmo `404` (regra 10, item 6). O chamador já achou a aplicação no alcance do professor.
 */
async function exigirAlunoDoLote(banco: Database | DatabaseTransaction, aplicacao: AplicacaoParaCorrigir, alunoId: string): Promise<void> {
  if (aplicacao.modo !== 'papel_foto') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
  if (!(await new RespostasDoPapelRepository(banco).hasTentativa(aplicacao.id, alunoId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
}

/**
 * O professor lança, por aluno, o nível de cada critério e a devolutiva das discursivas da prova no papel (assistente-e-papel-na-discursiva, 7.0; RF5; Tech Spec §4, §5 "Lançar", §6 e §7). **O texto do aluno não entra no sistema** e a IA não
 * chega a nada daqui (D55; regra 70, item 2a): o professor lê a folha e marca. Só o professor com vínculo confirmado na turma e na disciplina, na aplicação **encerrada**. Não há correção cega no papel.
 * Este service não escreve log, e o `DomainException` leva só o código (regra 20, itens 9 e 11).
 */
export class DiscursivasDoPapelService {
  constructor(private readonly banco: Database) {}

  /** `GET …/papel/alunos/:alunoId/discursivas`: as discursivas do aluno, cada uma com a versão mais nova do lançamento, aprovada ou não (depois do `reabrir`, a pendente). */
  async read(id: string, alunoId: string): Promise<DiscursivasDoAlunoNoPapelResponse> {
    return this.banco.transaction(async (tx) => {
      const repositorio = new CorrecaoDiscursivaRepository(tx)
      const aplicacao = await repositorio.aplicacao(id)
      if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      await exigirAlunoDoLote(tx, aplicacao, alunoId)
      const nome = await repositorio.nomeDoAluno(alunoId)
      if (nome === undefined) throw new InvariantException('aluno do lote sem usuário')
      const lancadas = new Map((await repositorio.correcoesDoAluno(id, alunoId)).map((correcao) => [correcao.numero, correcao]))
      const { questoes, discursivas = [] } = conteudoDeAtividadeSchema.parse(aplicacao.conteudo)
      return discursivasDoAlunoNoPapelResponseSchema.parse({
        aluno: { id: alunoId, nome },
        discursivas: discursivas.map((discursiva, indice) => {
          const numero = questoes.length + indice + 1
          const correcao = lancadas.get(numero)
          return { numero, questao: questaoParaCorrigir(discursiva), ...(correcao === undefined ? {} : { correcao: lancamentoDaTela(correcao) }) }
        }),
      })
    })
  }

  /** `PUT …/papel/alunos/:alunoId/discursivas/:numero`: o núcleo da correção (`corrigirDiscursiva`), com o aluno pelo `id`, sem cegueira e com `niveis` nulo como em branco: quem leu a folha é o professor, e o sistema não sabe se havia texto. */
  async lancar(id: string, alunoId: string, numero: number, pedido: LancarDiscursivaRequest): Promise<CorrecaoDaDiscursivaNoPapel> {
    return this.banco.transaction(async (tx) => {
      const { salva } = await corrigirDiscursiva(tx, id, numero, pedido, async (_repositorio, aplicacao) => {
        await exigirAlunoDoLote(tx, aplicacao, alunoId)
        return { alunoId, escrita: pedido.niveis !== null, cega: false }
      })
      return correcaoDaDiscursivaNoPapelSchema.parse(lancamentoDaTela(salva))
    })
  }
}
