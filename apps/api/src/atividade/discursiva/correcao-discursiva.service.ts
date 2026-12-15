import { AuditoriaRecorder, CorrecaoDeObjetivaRepository, DomainException, SuspensaoRepository, exigirFuncaoAtiva, substituirOAprovado, type Database, type DatabaseTransaction } from '@educa/core'
import {
  conteudoDeAtividadeSchema,
  countCaracteres,
  ErrorCode,
  InvariantException,
  MAXIMO_DA_DEVOLUTIVA,
  respostaCorrigidaResponseSchema,
  respostasDiscursivasResponseSchema,
  type CorrigirRespostaDiscursivaRequest,
  type Discursiva,
  type QuestaoParaCorrigir,
  type RespostaCorrigidaResponse,
  type RespostasDiscursivasResponse,
} from '@educa/shared'
import { CorrecaoRepository } from '../correcao/correcao.repository.js'
import { CorrecaoDiscursivaRepository, type AplicacaoParaCorrigir, type CorrecaoLida } from './correcao-discursiva.repository.js'

const registro = new AuditoriaRecorder()

/** A discursiva que o `numero` aponta: depois das objetivas, na ordem escrita. Nenhuma, quando o número é de uma objetiva ou passa da última. */
function discursivaDoNumero(conteudo: unknown, numero: number): Discursiva | undefined {
  const { questoes, discursivas } = conteudoDeAtividadeSchema.parse(conteudo)
  return discursivas?.[numero - questoes.length - 1]
}

/**
 * A correção online só serve a prova online: a do papel tem o lançamento por aluno (`DiscursivasDoPapelService`), e o texto dela não entra no sistema, de modo que a lista seria só de respostas em branco. A aplicação do papel responde o 404 do inexistente
 * (regra 10, item 6). Fica nas duas rotas online, e não no núcleo `corrigirDiscursiva`, que o lançamento do papel também usa.
 */
function exigirProvaOnline({ modo }: Pick<AplicacaoParaCorrigir, 'modo'>): void {
  if (modo === 'papel_foto') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
}

/** A correção como a tela a lê. `niveis` nulo é a resposta em branco; a devolutiva vazia é nula. */
function correcaoDaTela({ niveis, devolutiva, corrigidaEm, aprovadaEm }: CorrecaoLida) {
  return { niveis, devolutiva, corrigidaEm: corrigidaEm.toISOString(), aprovada: aprovadaEm !== null }
}

/** A questão como o professor a lê para corrigir ou lançar: sem habilidade, e com a rubrica mesmo quando o aluno não a lê. */
export function questaoParaCorrigir({ formato, enunciado, genero, textoMotivador, limiteDeCaracteres, rubrica }: Discursiva): QuestaoParaCorrigir {
  return { formato, enunciado, ...(genero === undefined ? {} : { genero }), ...(textoMotivador === undefined ? {} : { textoMotivador }), limiteDeCaracteres, rubrica }
}

/** Um nível por critério, dentro dos níveis dele; a resposta em branco não tem nível nenhum. */
function niveisConferem(niveis: number[] | null, criterios: Discursiva['rubrica']['criterios'], escrita: boolean): boolean {
  if (!escrita) return niveis === null
  if (niveis === null || niveis.length !== criterios.length) return false
  return criterios.every((criterio, indice) => {
    const nivel = niveis[indice] ?? -1
    return nivel >= 0 && nivel < criterio.niveis.length
  })
}

/** A devolutiva vazia ou só de espaços é nula; a que passa do teto do formato é `ENTRADA_INVALIDA`. */
function devolutivaDaCorrecao(devolutiva: string | null, formato: Discursiva['formato']): string | null {
  const texto = devolutiva === null || devolutiva.trim() === '' ? null : devolutiva
  if (texto !== null && countCaracteres(texto) > MAXIMO_DA_DEVOLUTIVA[formato]) throw new DomainException(ErrorCode.ENTRADA_INVALIDA)
  return texto
}

/** O `aluno` só volta quando o nome já foi lido: na cega, `nome` é `undefined`. */
function respostaCorrigida(ref: string, salva: CorrecaoLida, alunoId: string, nome: string | undefined): RespostaCorrigidaResponse {
  return respostaCorrigidaResponseSchema.parse({ ref, correcao: correcaoDaTela(salva), ...(nome === undefined ? {} : { aluno: { id: alunoId, nome } }) })
}

/**
 * Depois da primeira aprovação, a resposta sem pendente (a aprovada, ou a em branco sem correção) só muda reabrindo (RF16): sem `reabrir`, `CONFLITO`. Diz se a gravação é uma reabertura; a resposta com versão pendente, ou a aplicação
 * que nunca teve o lote aprovado, grava como sempre, e o `reabrir` que não tem o que reabrir não faz nada.
 */
async function isReabertura(repositorio: CorrecaoDiscursivaRepository, id: string, alunoId: string, numero: number, reabrir: boolean): Promise<boolean> {
  const ultima = await repositorio.correcaoDe(id, alunoId, numero)
  if (ultima?.aprovadaEm === null || !(await repositorio.loteJaAprovado(id))) return false
  if (!reabrir) throw new DomainException(ErrorCode.CONFLITO)
  return true
}

/**
 * O lote pendente em que a versão da reabertura espera a validação nova (Tech Spec §5.7): o que já existe (outra reabertura, o gabarito corrigido da F6d), em que ela só se junta; senão nasce um que substitui o aprovado, com as objetivas
 * recorrigidas iguais (`substituirOAprovado`). A aplicação já está travada em `for update`: a rejeição e a aprovação (`for key share`) esperam, e a reabertura de outro aluno relê o lote que esta deixou. Função suspensa não corrige, e então
 * a reabertura é recusada **sem gravar**: a versão pendente sem lote ficaria presa, porque retomada a função o lote vigente já está no gabarito e a rotina não o escreveria.
 */
async function loteDaReabertura(tx: DatabaseTransaction, aplicacao: AplicacaoParaCorrigir): Promise<string> {
  const lotes = new CorrecaoDeObjetivaRepository(tx)
  const { pendente } = await lotes.lotesVigentes(aplicacao.id)
  if (pendente !== undefined) return pendente.id
  await exigirFuncaoAtiva(new SuspensaoRepository(tx), 'correcao_de_objetiva')
  await substituirOAprovado(tx, aplicacao, () => Promise.resolve(false))
  const { pendente: nova } = await lotes.lotesVigentes(aplicacao.id)
  if (nova === undefined) throw new InvariantException('lote da reabertura não criado')
  return nova.id
}

/** De quem é a correção, como o caminho que chama achou o aluno: o `id`, se há o que marcar (`escrita`) e se o nome está escondido na hora (`cega`). */
export interface AlunoDaCorrecao {
  readonly alunoId: string
  readonly escrita: boolean
  readonly cega: boolean
}

/** Como o caminho acha o aluno, **já com a aplicação travada e encerrada**: a correção online pela `ref`, o lançamento do papel pelo `id`. Quem não acha lança o 404 do inexistente. */
export type AcharOAluno = (repositorio: CorrecaoDiscursivaRepository, aplicacao: AplicacaoParaCorrigir) => Promise<AlunoDaCorrecao>

/**
 * O núcleo da gravação, um só para a correção online e para o lançamento do papel (discursiva-e-redacao, 7.0 e 9.0; assistente-e-papel-na-discursiva, 7.0; Tech Spec §5, "Lançar"): trava a aplicação em `for update` antes de ler qualquer
 * versão, só grava com ela encerrada e no `numero` de discursiva, confere os níveis contra a rubrica e os tetos da devolutiva, reabre depois da aprovação (com a suspensão e o lote substituto) e grava na pendente. Corre na transação de quem chama.
 * **Nada aqui lê o texto para julgá-lo** (D55; regra 70, item 2a).
 */
export async function corrigirDiscursiva(
  tx: DatabaseTransaction,
  id: string,
  numero: number,
  { niveis, devolutiva, reabrir }: CorrigirRespostaDiscursivaRequest,
  acharOAluno: AcharOAluno,
): Promise<{ readonly salva: CorrecaoLida; readonly alunoId: string; readonly cega: boolean }> {
  const repositorio = new CorrecaoDiscursivaRepository(tx)
  const aplicacao = await repositorio.aplicacaoTravada(id)
  if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
  const discursiva = discursivaDoNumero(aplicacao.conteudo, numero)
  if (discursiva === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
  const { alunoId, escrita, cega } = await acharOAluno(repositorio, aplicacao)

  // A em branco não tem o que marcar: nível nenhum. A escrita tem um nível por critério, dentro dos níveis dele.
  if (!niveisConferem(niveis, discursiva.rubrica.criterios, escrita)) throw new DomainException(ErrorCode.NIVEL_INVALIDO)
  const texto = devolutivaDaCorrecao(devolutiva, discursiva.formato)
  const reabre = await isReabertura(repositorio, id, alunoId, numero, reabrir === true)
  const entregaId = reabre ? await loteDaReabertura(tx, aplicacao) : undefined

  const salva = await repositorio.save({ atividadeAplicadaId: id, alunoId, numero, niveis, devolutiva: texto, cega })
  if (entregaId !== undefined) await registro.save(tx, 'correcao_discursiva.reaberta', { entidadeId: id, depois: { alunoId, numero, versao: salva.versao, entregaId } })
  return { salva, alunoId, cega }
}

/**
 * O professor lê e corrige a discursiva e a redação, às cegas (discursiva-e-redacao, 7.0; RF11 a RF14; Tech Spec §4, §5.5 e §7b). **O sistema só organiza** (D55; regra 70, item 2a): lista quem abriu a prova, na ordem da `ref`, esconde o nome
 * quando a correção é cega e guarda o que o professor marcou. Nada aqui lê o texto para julgá-lo, e este arquivo não chama a porta de IA.
 *
 * - **Só com a aplicação encerrada.** Antes, e com o `numero` que não é de discursiva, a resposta é o 404 do inexistente (regra 10, item 6; regra 70, item 7).
 * - **O nome volta com o lote corrigido** (`revelada`): nenhuma resposta escrita da aplicação, em nenhuma discursiva, sem correção. É por lote, e não por questão.
 * - **O `PUT`** trava a aplicação em `for update` antes de ler qualquer versão, acha o aluno recalculando a `ref` sob a trava (a tentativa apagada no meio dá 404), confere os níveis contra a rubrica e os tetos da devolutiva, e grava na pendente.
 *   O que grava e o que erra **nunca leva aluno, tentativa ou semente** na cega, nem texto: o `DomainException` leva só o código (regra 20, itens 9 e 11).
 * - **Depois da aprovação, `reabrir`** (9.0; RF16): a versão seguinte nasce pendente, num lote pendente que espera validação nova, e o aluno segue lendo a aprovada. Sem `reabrir`, `CONFLITO`. A rejeição do lote substituto apaga as pendentes (`EntregaService.decidir`).
 */
export class CorrecaoDiscursivaService {
  constructor(private readonly banco: Database) {}

  /** Quantas respostas escritas da aplicação inteira esperam alguma correção. Zero revela os nomes. */
  async #semCorrecao(tx: DatabaseTransaction, id: string): Promise<number> {
    const contagens = await new CorrecaoRepository(tx).consultaDasPendentes(id)
    return contagens.reduce((soma, { quantas }) => soma + quantas, 0)
  }

  async read(id: string, numero: number): Promise<RespostasDiscursivasResponse> {
    return this.banco.transaction(async (tx) => {
      const repositorio = new CorrecaoDiscursivaRepository(tx)
      const aplicacao = await repositorio.aplicacao(id)
      if (aplicacao === undefined || aplicacao.estado !== 'encerrada') throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      exigirProvaOnline(aplicacao)
      const discursiva = discursivaDoNumero(aplicacao.conteudo, numero)
      if (discursiva === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
      const revelada = (await this.#semCorrecao(tx, id)) === 0
      const comNome = !aplicacao.correcaoCega || revelada
      const [respostas, correcoes] = await Promise.all([repositorio.respostas(id, numero, comNome), repositorio.correcoes(id, numero)])
      const doAluno = new Map(correcoes.map((correcao) => [correcao.alunoId, correcao]))
      return respostasDiscursivasResponseSchema.parse({
        cega: aplicacao.correcaoCega,
        revelada,
        questao: questaoParaCorrigir(discursiva),
        respostas: respostas.map(({ ref, alunoId, texto, escrita, nome }, indice) => {
          const correcao = doAluno.get(alunoId)
          return {
            ref,
            ordem: indice + 1,
            texto: texto ?? '',
            emBranco: !escrita,
            ...(correcao === undefined ? {} : { correcao: correcaoDaTela(correcao) }),
            ...(nome === null ? {} : { aluno: { id: alunoId, nome } }),
          }
        }),
      })
    })
  }

  async corrigir(id: string, numero: number, ref: string, pedido: CorrigirRespostaDiscursivaRequest): Promise<RespostaCorrigidaResponse> {
    return this.banco.transaction(async (tx) => {
      const { salva, alunoId, cega } = await corrigirDiscursiva(tx, id, numero, pedido, async (repositorio, aplicacao) => {
        exigirProvaOnline(aplicacao)
        const alunoId = await repositorio.alunoDaRef(id, ref)
        if (alunoId === undefined) throw new DomainException(ErrorCode.NAO_ENCONTRADO)
        const escrita = await repositorio.escrita(id, alunoId, numero)
        // Calculada antes da reabertura, com o mesmo resultado de depois: só se reabre com o lote aprovado, e aí nenhuma resposta está sem correção.
        const cega = aplicacao.correcaoCega && (await this.#semCorrecao(tx, id)) > 0
        return { alunoId, escrita, cega }
      })
      const nome = cega ? undefined : await new CorrecaoDiscursivaRepository(tx).nomeDoAluno(alunoId)
      return respostaCorrigida(ref, salva, alunoId, nome)
    })
  }
}
