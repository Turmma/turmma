import type { SchoolSemaphore, Vaga } from '@educa/core'
import type { MotivoDoPdfOcupado } from '@educa/shared'

interface VagasDoPdf {
  /** Devolve as três vagas. Pode ser chamada de novo: só a primeira vale. */
  release(): Promise<void>
}

/** Ou as três vagas, ou o motivo da primeira recusa. */
export type TentativaDeVagaDoPdf = { readonly vagas: VagasDoPdf } | { readonly motivo: MotivoDoPdfOcupado }

/** Em quantos segundos o cliente tenta de novo, por motivo: o PDF do próprio usuário termina logo; o da escola e o da instância dependem dos outros. */
export const ESPERA_DO_PDF_OCUPADO_SEGUNDOS: Readonly<Record<MotivoDoPdfOcupado, number>> = { usuario: 5, escola: 15, instancia: 10 }

export interface LimiteDoPdfOptions {
  /** Quantos PDFs este processo gera ao mesmo tempo. */
  readonly porInstancia: number
  /** Um por usuário: a chave é o `usuarioId`. */
  readonly porUsuario: Pick<SchoolSemaphore, 'ocupar'>
  /** Três por escola: a chave é o `escolaId`. */
  readonly porEscola: Pick<SchoolSemaphore, 'ocupar'>
}

/**
 * Os três limites do PDF dos cadernos (prova-no-papel, 4.0; Tech Spec §7c, "Limite"; regra 80, itens 1, 3 e 7). **Nesta ordem**: a instância (quantos PDFs este processo gera ao mesmo tempo), o usuário (`rl:pdf:u:{usuarioId}`, um por vez) e a escola
 * (`rl:pdf:e:{escolaId}`, três ao mesmo tempo). O PDF é a única rota quente da prova no papel (7h20, a turma inteira imprime), e é CPU síncrona de até uns 2 s: sem teto, uma manhã de segunda a deixa lenta para todas as escolas da instância.
 *
 * - **A instância é um contador do próprio processo**, e não estado compartilhado (regra 80, item 5): ela protege um recurso do processo (a CPU dele), e a outra instância tem a sua. O teto vem da montagem (o padrão é `PDFS_POR_INSTANCIA`).
 * - **O usuário e a escola são `SchoolSemaphore` no Redis de cache**: vaga com token e validade (o processo que morre não prende a escola) e, com o Redis fora, o seguro em memória com o teto dividido pelas instâncias.
 * - **A recusa devolve na hora as vagas já tomadas**, de modo que o usuário que bateu no limite da escola não segura a vaga da instância: quem recusa não ocupa nada. E `release()` solta as três, uma vez só (a segunda chamada não faz nada), no `finally` de quem as tomou.
 */
export class LimiteDoPdf {
  #emUsoNaInstancia = 0

  constructor(private readonly opcoes: LimiteDoPdfOptions) {}

  async ocupar(usuarioId: string, escolaId: string): Promise<TentativaDeVagaDoPdf> {
    if (this.#emUsoNaInstancia >= this.opcoes.porInstancia) return { motivo: 'instancia' }
    this.#emUsoNaInstancia += 1
    const tomadas: Vaga[] = []
    // Toda saída que não entrega as três vagas devolve as tomadas e a da instância, mesmo que a devolução de uma falhe.
    const desistir = async (): Promise<void> => {
      try {
        await Promise.all(tomadas.map((vaga) => vaga.release()))
      } finally {
        this.#emUsoNaInstancia -= 1
      }
    }
    let recusado: MotivoDoPdfOcupado | undefined
    try {
      const doUsuario = await this.opcoes.porUsuario.ocupar(usuarioId)
      if (doUsuario === undefined) {
        recusado = 'usuario'
      } else {
        tomadas.push(doUsuario)
        const daEscola = await this.opcoes.porEscola.ocupar(escolaId)
        if (daEscola === undefined) recusado = 'escola'
        else tomadas.push(daEscola)
      }
    } catch (erro) {
      // O que quebrou entre as tomadas não deixa vaga para trás.
      await desistir()
      throw erro
    }
    if (recusado !== undefined) {
      await desistir()
      return { motivo: recusado }
    }
    let liberada = false
    return {
      vagas: {
        release: async () => {
          if (liberada) return
          liberada = true
          await desistir()
        },
      },
    }
  }
}
