import { escola, Unscoped, type DatabaseExecutor } from '@educa/core'
import { eq } from 'drizzle-orm'

/**
 * Se a escola do `:id` do caminho existe (agentes, tarefa 3.0). O `GET` das funções responde `NAO_ENCONTRADO` à escola que não existe, igual ao `POST` que não achou o que
 * retomar (regra 10, item 6): sem isto, a escola inexistente devolveria a lista das sete funções sem suspensão, e a resposta confirmaria, por diferença, que o id existe. Só um
 * sim ou não: nenhum dado da escola sai daqui. Fica ao lado do módulo, e não no `PainelRepository`, porque a cerca daquele é de três métodos e um quarto é mudança da spec dele.
 */
export class EscolaDoCaminhoRepository {
  constructor(private readonly banco: DatabaseExecutor) {}

  @Unscoped('painel do operador: confere só que a escola do caminho existe, para responder como a inexistente; devolve um sim ou não, sem dado da escola')
  async existe(escolaId: string): Promise<boolean> {
    const [linha] = await this.banco.select({ id: escola.id }).from(escola).where(eq(escola.id, escolaId)).limit(1)
    return linha !== undefined
  }
}
