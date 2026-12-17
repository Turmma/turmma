import {
  AuditoriaRecorder,
  DomainException,
  postgresErrorIn,
  requireContextOperador,
  SuspensaoRepository,
  type Database,
  type DatabaseTransaction,
  type SuspensaoVigente,
} from '@educa/core'
import {
  CHAVES_DE_FUNCAO,
  ErrorCode,
  FUNCOES,
  funcaoDaEscolaNaOperacaoResponseSchema,
  funcoesDaEscolaNaOperacaoResponseSchema,
  type ChaveDeFuncao,
  type FuncaoDaEscolaNaOperacao,
  type FuncoesDaEscolaNaOperacaoResponse,
  type SuspenderPelaTurmmaRequest,
  type SuspensaoDaTurmma,
} from '@educa/shared'
import { Logger } from '@nestjs/common'
import { autorDaSessao, naEscola, noContextoDaEscola } from '../escrita-do-operador.js'
import { EscolaDoCaminhoRepository } from './escola-do-caminho.repository.js'
import { SuspensaoPelaTurmmaRepository, type VigenteDaTurmma } from './suspensao-pela-turmma.repository.js'

const registro = new AuditoriaRecorder()

function daTurmma(suspensao: VigenteDaTurmma | undefined): SuspensaoDaTurmma | null {
  if (suspensao === undefined) return null
  return { suspensaEm: suspensao.suspensaEm.toISOString(), motivo: suspensao.motivo, suspensaPor: suspensao.suspensaPor }
}

/**
 * Uma função do catálogo como a Operação a lê numa escola (as sete, na ordem dele, são o `map` de `#lidas`): a suspensão da Turmma em todas, a da Turmma nesta escola e a da coordenação (só leitura). As três coexistem, e uma não esconde a outra
 * (RF10). A da coordenação vem da porta (`SuspensaoRepository.vigentes`, sem o apelido nem o id de quem suspendeu), e as da Turmma do `SuspensaoPelaTurmmaRepository`, que é quem guarda o apelido que só a Operação lê.
 */
function funcaoDaEscola(chave: ChaveDeFuncao, vigentesDaTurmma: readonly VigenteDaTurmma[], vigentes: readonly SuspensaoVigente[]): FuncaoDaEscolaNaOperacao {
  const coordenacao = vigentes.flatMap((suspensao) => (suspensao.origem === 'coordenacao' ? [suspensao] : [])).find((suspensao) => suspensao.funcao === chave)
  return {
    chave,
    nome: FUNCOES[chave].nome,
    emTodas: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave && suspensao.emTodas)),
    naEscola: daTurmma(vigentesDaTurmma.find((suspensao) => suspensao.funcao === chave && !suspensao.emTodas)),
    pelaCoordenacao: coordenacao === undefined ? null : { suspensaEm: coordenacao.suspensaEm.toISOString(), motivo: coordenacao.motivo },
  }
}

/**
 * A Operação suspende e retoma uma função numa escola (agentes, 3.0; D60, D76; RF8, RF10, RF13): o `GET`, o `POST …/suspender` e o `POST …/retomar` de `/v1/operacao/escolas/:id/funcoes`, no contexto **da escola do
 * caminho** (nunca de uma escola do token: o operador não tem), com o autor conferido na transação da escrita (`autorDaSessao`).
 *
 * - **Suspender** numa transação: `insert … on conflict do nothing` sobre o índice parcial, e só se a linha nasceu agora grava a auditoria `funcao.suspensa_pela_turmma` na escola, com `autor_operador` (o apelido).
 *   A escola a lê como "Turmma" (`autorParaAEscola`). Suspender a que já está suspensa devolve a função, sem segunda linha e sem segunda auditoria.
 * - **Retomar** numa transação: `update … where retomada_em is null returning`, e só com a linha devolvida audita `funcao.retomada_pela_turmma`. Fecha **só a da Turmma nesta escola**: a "em todas" (4.0) e a da
 *   coordenação seguem, e a coordenação também não retoma a da Turmma (RF10). Sem linha, `NAO_ENCONTRADO`, e nada é gravado.
 * - Escola que não existe, chave fora do catálogo e retomar o que não está suspenso respondem o mesmo `NAO_ENCONTRADO` (regra 10, item 6). A escola sem ano letivo em curso funciona: o contexto é só a escola.
 * - O log leva o evento e os ids do contexto (`operacao.funcao.suspensa`, `operacao.funcao.retomada`): nunca o apelido (regra 20, item 9). A função e o motivo estão na auditoria.
 */
export class FuncoesDaOperacaoService {
  readonly #logger = new Logger('operacao')

  constructor(private readonly banco: Database) {}

  /**
   * As sete funções na escola do `:id`. Escola que não existe é `NAO_ENCONTRADO`, e não a lista de funções sem suspensão. A conferência da escola e a leitura das suspensões são **duas leituras fora de transação**: se a escola
   * for apagada entre as duas, a lista sai sem suspensão, e nenhum dado de outra escola é alcançado (a leitura é presa à escola do caminho).
   */
  async funcoesDaEscola(escolaId: string): Promise<FuncoesDaEscolaNaOperacaoResponse> {
    if (!(await new EscolaDoCaminhoRepository(this.banco).existe(escolaId))) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
    const funcoes = await noContextoDaEscola(escolaId, () => this.#lidas(this.banco, escolaId))
    return funcoesDaEscolaNaOperacaoResponseSchema.parse({ funcoes })
  }

  async suspender(escolaId: string, chave: ChaveDeFuncao, { motivo }: SuspenderPelaTurmmaRequest): Promise<FuncaoDaEscolaNaOperacao> {
    const autor = autorDaSessao(requireContextOperador())
    try {
      const resultado = await noContextoDaEscola(escolaId, () =>
        this.banco.transaction(async (tx) => {
          const autorOperador = await autor(tx)
          const suspensaoId = await new SuspensaoPelaTurmmaRepository(tx).suspender({ escolaId, funcao: chave, motivo, suspensaPor: autorOperador })
          // Só a suspensão que nasceu agora é auditada: o segundo clique acha a vigente e não repete o registro.
          if (suspensaoId !== undefined) await registro.save(tx, 'funcao.suspensa_pela_turmma', { entidadeId: suspensaoId, depois: { funcao: chave, motivo, emTodas: false }, autorOperador })
          return { nasceu: suspensaoId !== undefined, funcao: await this.#funcao(tx, escolaId, chave) }
        }),
      )
      if (resultado.nasceu) naEscola(escolaId, () => this.#logger.log('operacao.funcao.suspensa'))
      return resultado.funcao
    } catch (erro) {
      // foreign_key_violation: a escola do caminho não existe.
      if (postgresErrorIn(erro)?.code === '23503') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      // O resto do banco (um timeout, uma conexão) é do filtro global, que o traduz como o das outras rotas.
      throw erro
    }
  }

  async retomar(escolaId: string, chave: ChaveDeFuncao): Promise<FuncaoDaEscolaNaOperacao> {
    const autor = autorDaSessao(requireContextOperador())
    const funcao = await noContextoDaEscola(escolaId, () =>
      this.banco.transaction(async (tx) => {
        const autorOperador = await autor(tx)
        const retomada = await new SuspensaoPelaTurmmaRepository(tx).retomar({ escolaId, funcao: chave, retomadaPor: autorOperador })
        if (retomada === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        await registro.save(tx, 'funcao.retomada_pela_turmma', {
          entidadeId: retomada.id,
          antes: { funcao: chave, suspensaEm: retomada.suspensaEm.toISOString(), emTodas: false },
          depois: { retomadaEm: retomada.retomadaEm.toISOString() },
          autorOperador,
        })
        return this.#funcao(tx, escolaId, chave)
      }),
    )
    naEscola(escolaId, () => this.#logger.log('operacao.funcao.retomada'))
    return funcao
  }

  /** Lê no contexto da escola, que a porta exige: a da coordenação e a da Turmma na escola e em todas, pela porta, mais as da Turmma com o apelido. */
  async #vigentes(executor: Database | DatabaseTransaction, escolaId: string): Promise<[readonly VigenteDaTurmma[], readonly SuspensaoVigente[]]> {
    return [await new SuspensaoPelaTurmmaRepository(executor).vigentesDaEscola(escolaId), await new SuspensaoRepository(executor).vigentes()]
  }

  async #lidas(executor: Database | DatabaseTransaction, escolaId: string): Promise<FuncaoDaEscolaNaOperacao[]> {
    const [daTurmma, vigentes] = await this.#vigentes(executor, escolaId)
    return CHAVES_DE_FUNCAO.map((chave) => funcaoDaEscola(chave, daTurmma, vigentes))
  }

  async #funcao(executor: Database | DatabaseTransaction, escolaId: string, chave: ChaveDeFuncao): Promise<FuncaoDaEscolaNaOperacao> {
    const [daTurmma, vigentes] = await this.#vigentes(executor, escolaId)
    return funcaoDaEscolaNaOperacaoResponseSchema.parse(funcaoDaEscola(chave, daTurmma, vigentes))
  }
}
