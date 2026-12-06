import { DomainException, venceu, type Database } from '@educa/core'
import { countCaracteres, ErrorCode, respostaDiscursivaSalvaResponseSchema, type EscreverRespostaDiscursivaRequest, type RespostaDiscursivaSalvaResponse } from '@educa/shared'
import { MinhaAtividadeRepository } from '../minha-atividade/minha-atividade.repository.js'
import { limiteDaTentativaDoAluno, recusarNoPapel } from '../minha-atividade/minha-atividade.service.js'
import { RespostaDiscursivaRepository } from './resposta-discursiva.repository.js'

/**
 * O aluno grava o texto da discursiva ou da redação (discursiva-e-redacao, 5.0; RF8, RF9; Tech Spec §5.3; regra 80, itens 6 e 7). **Nada aqui lê o texto para julgar:** conta os caracteres e guarda (D55; regra 70, item 2a: em redação e discursiva a IA não corrige, não avalia e não pré-corrige, e este arquivo não chama a porta de IA).
 *
 * - **A ordem é a de `MinhaAtividadeService.responder`**: a aplicação em `for share` (o encerramento, que a trava em `for update`, espera a gravação em curso, e a que chega depois a relê `encerrada`) e a tentativa em
 *   `for update` (é ela que ordena duas abas e o envio). Tudo é conferido **com as duas travadas**.
 * - **Recusa sem gravar nada**: encerrada ou enviada (`ATIVIDADE_ENCERRADA`), limite vencido pelo relógio do banco (`TEMPO_ESGOTADO`), texto acima do limite da questão, contado por pontos de código, a mesma função que a web
 *   usa (`TEXTO_ACIMA_DO_LIMITE`). Quem não alcança a atividade, quem não começou, a prova no papel e o `numero` que não é discursiva respondem o mesmo `NAO_ENCONTRADO`.
 * - **O texto não vai a log nem volta no erro** (regra 20, itens 9 e 11): este service não escreve log, e o `DomainException` leva só o código.
 */
export class RespostaDiscursivaService {
  constructor(private readonly banco: Database) {}

  async escrever(id: string, numero: number, { texto, sequencia }: EscreverRespostaDiscursivaRequest): Promise<RespostaDiscursivaSalvaResponse> {
    const gravada = await this.banco.transaction(async (tx) => {
      const atividades = new MinhaAtividadeRepository(tx)
      const atividade = await atividades.lockParaEscrever(id, numero)
      if (atividade === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      recusarNoPapel(atividade.modo)
      // A discursiva que a atividade não tem não existe, em qualquer estado dela: o número de uma objetiva responde o 404 do inexistente também na atividade encerrada, e só depois vem o estado (a ordem não se inverte).
      if (atividade.limiteDeCaracteres === null) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      if (atividade.estado !== 'aberta') throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
      const tentativa = await atividades.tentativaTravada(id)
      if (tentativa === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      if (tentativa.enviadaEm !== null) throw new DomainException(ErrorCode.ATIVIDADE_ENCERRADA)
      if (venceu(await limiteDaTentativaDoAluno(tx, id, tentativa), tentativa.agora)) throw new DomainException(ErrorCode.TEMPO_ESGOTADO)
      if (countCaracteres(texto) > atividade.limiteDeCaracteres) throw new DomainException(ErrorCode.TEXTO_ACIMA_DO_LIMITE)
      return new RespostaDiscursivaRepository(tx).save(id, numero, texto, sequencia)
    })
    return respostaDiscursivaSalvaResponseSchema.parse({ sequencia: gravada })
  }
}
