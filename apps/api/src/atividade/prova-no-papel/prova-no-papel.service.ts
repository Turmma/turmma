import { DomainException, type Database } from '@educa/core'
import { ErrorCode, InvariantException, folhasResponseSchema, reimpressaoResponseSchema, type FolhasResponse, type ReimpressaoResponse, type SituacaoDaFolha } from '@educa/shared'
import { AtividadeAplicadaRepository } from '../atividade-aplicada/atividade-aplicada.repository.js'
import { novoCodigoDaFolha } from './codigo-da-folha.js'
import { FolhasRepository } from './folhas.repository.js'

/**
 * A prova no papel, do lado das folhas (prova-no-papel, 3.0; RF4 e RF14; Tech Spec §4, §5 passo 2, §6 e §7c): a lista de quem tem folha e a reimpressão. Só o professor da turma e da disciplina. Duas recusas, cada uma com um corpo só (regra 10, item 6):
 * a **aplicação** que ele não alcança (de outra escola, de outra turma, de outra disciplina, a online, a encerrada na reimpressão, a inexistente) responde `NAO_ENCONTRADO`; o **`alunoId`** que não é desta prova (de outra turma, de outra escola, quem não é
 * aluno, o inexistente) responde `FOLHA_NAO_E_DESTA_PROVA`, o código que a 5.0 usa também para o código de folha antigo. O id fora do formato é `NAO_ENCONTRADO`, da validação da rota. Nada que sai daqui leva versão, ordem, gabarito nem explicação, e nada vem de IA:
 * a situação `manual` é a da resposta lançada por professor ou coordenação (`registrada_por`), nunca a de um modelo.
 */
export class ProvaNoPapelService {
  constructor(private readonly banco: Database) {}

  /** `GET …/papel/folhas`: um aluno por linha, com a situação e as contagens (RF14). Serve a prova aberta e a encerrada. */
  async folhas(aplicacaoId: string): Promise<FolhasResponse> {
    const folhas = new FolhasRepository(this.banco)
    const aplicacao = await folhas.aplicacao(aplicacaoId)
    if (aplicacao === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const alunos = await folhas.lista(aplicacaoId, aplicacao.turmaId)
    const quantos = (situacao: SituacaoDaFolha): number => alunos.filter((aluno) => aluno.situacao === situacao).length
    return folhasResponseSchema.parse({ alunos, contagens: { alunos: alunos.length, lidas: quantos('lida'), manuais: quantos('manual'), faltam: quantos('falta'), semFolha: quantos('sem_folha') } })
  }

  /**
   * `POST …/papel/folhas/:alunoId/reimpressao` (RF4): troca o código da folha ativa, na mesma versão, e o antigo deixa de valer; ao aluno sem folha (o que entrou depois), dá a primeira, na versão de menos folhas. Tudo na ordem de travas
   * da §7c: `for share` na aplicação (aberta), depois `for update` na folha ativa. **Em paralelo, o segundo pedido devolve o código que o primeiro criou**: a folha que ele esperava já foi substituída e não casa mais com o `for update`, então
   * ele relê a ativa em vez de trocá-la de novo; e a primeira folha de dois pedidos é a do `ON CONFLICT … DO NOTHING`, sem `23505`.
   */
  async reimprimir(aplicacaoId: string, alunoId: string): Promise<ReimpressaoResponse> {
    const codigo = await this.banco.transaction(async (tx) => {
      const folhas = new FolhasRepository(tx)
      const aplicacao = await folhas.aplicacaoTravada(aplicacaoId)
      // Depois de encerrar não se reimprime: a leitura acabou, e o lote já foi corrigido (RF4: "até encerrar").
      if (aplicacao === undefined || aplicacao.estado !== 'aberta') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      const ativa = await folhas.folhaAtivaTravada(aplicacaoId, alunoId)
      if (ativa !== undefined) {
        await folhas.substituir(ativa.id)
        const nova = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: ativa.versao, codigo: novoCodigoDaFolha() })
        if (nova === undefined) throw new InvariantException('folha nova não gravada')
        return nova.codigo
      }
      const daVez = await folhas.folhaAtiva(aplicacaoId, alunoId)
      if (daVez !== undefined) return daVez.codigo
      // Sem folha ativa: a primeira só para quem está na turma de agora. O de outra turma, o de outra escola e o inexistente respondem igual.
      if (!(await new AtividadeAplicadaRepository(tx).alunosDaTurmaEntre(aplicacao.turmaId, [alunoId])).has(alunoId)) throw new DomainException(ErrorCode.FOLHA_NAO_E_DESTA_PROVA)
      const criada = await folhas.saveSeNaoTemAtiva(aplicacaoId, alunoId, { versao: await folhas.versaoComMenosFolhas(aplicacaoId), codigo: novoCodigoDaFolha() })
      if (criada !== undefined) return criada.codigo
      // O outro pedido do mesmo aluno gravou a folha primeiro: vale a dele.
      const dele = await folhas.folhaAtiva(aplicacaoId, alunoId)
      if (dele === undefined) throw new InvariantException('folha ativa sumiu depois do conflito')
      return dele.codigo
    })
    return reimpressaoResponseSchema.parse({ codigo })
  }
}
