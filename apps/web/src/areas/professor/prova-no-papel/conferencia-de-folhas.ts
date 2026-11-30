import { ErrorCode, InvariantException, type MarcaDaFolha, type MarcaGravada, type MarcaLida } from '@educa/shared'
import { ApiError } from '../../../api/client'
import { desfechoDoErro } from './fila-de-envio'
import type { ImagemRgba } from './leitor/imagem'
import type { QuestaoLida } from './leitor/leitor'

/** A questão em dúvida que a conferência mostra agora: a primeira da folha que o professor ainda não resolveu. */
export interface ConferenciaDaFolha {
  readonly codigo: string
  /** O nome como a lista da turma o escreve. */
  readonly nome: string
  /** A posição da questão no caderno, de 1. */
  readonly posicao: number
  /** Qual das questões em dúvida da folha esta é (de 1) e quantas são: "1 de 2". */
  readonly ordem: number
  readonly total: number
  /** O recorte da linha, só na memória da página; `undefined` se o leitor não o mandou (e então a escolha não vale: ninguém escolhe sem ver). */
  readonly recorte: ImagemRgba | undefined
}

/** A leitura anterior (a que a API tem) e a nova (a que está na memória da página), as duas na posição do caderno. */
export interface DuasLeiturasDaFolha {
  readonly codigo: string
  readonly nome: string
  readonly anterior: readonly MarcaGravada[]
  readonly nova: readonly MarcaGravada[]
}

/**
 * O que a confirmação de uma questão fez: `seguinte` (resolveu e há outra em dúvida, nada subiu), `enviada` (era a última e a folha foi gravada), `diferente` (era a última e a folha já tinha outras marcas: as duas
 * leituras), `fora_da_prova`, `erro` (não gravou: o professor tenta de novo) e `descartada` (a folha já não espera esta resposta: a leitura acabou, ou a folha foi lida de novo).
 */
export type DesfechoDaConfirmacao = 'seguinte' | 'enviada' | 'diferente' | 'fora_da_prova' | 'erro' | 'descartada'
/** O que "Usar a nova" fez: gravou, a folha deixou de ser desta prova, não gravou (tenta de novo) ou já não havia o que gravar. */
export type DesfechoDaTroca = 'enviada' | 'fora_da_prova' | 'erro' | 'descartada'

/**
 * As marcas de uma folha, na posição do caderno: a letra lida, ou "em branco", e, na questão que estava em dúvida, **a escolha do professor**, com `conferida: true` (D56). Só essa questão sai `conferida`: as outras
 * `false`, e `anulada` só existe como escolha dele, nunca como leitura (RF8). Questão em dúvida sem escolha: `undefined`, a folha ainda não pode subir.
 */
export function marcasConferidas(questoes: readonly QuestaoLida[], escolhas: ReadonlyMap<number, MarcaDaFolha>): MarcaLida[] | undefined {
  const marcas: MarcaLida[] = []
  for (const questao of questoes) {
    if (questao.leitura.resultado !== 'conferencia') {
      marcas.push({ posicao: questao.posicao, marca: questao.leitura.resultado === 'letra' ? questao.leitura.letra : 'branco', conferida: false })
      continue
    }
    const escolhida = escolhas.get(questao.posicao)
    if (escolhida === undefined) return undefined
    marcas.push({ posicao: questao.posicao, marca: escolhida, conferida: true })
  }
  return marcas
}

/** O que a leitura empresta à conferência e às duas leituras: o que ela sabe da lista, da rede, das linhas e da fila. */
export interface ContextoDaConferencia {
  readonly nomeDaFolha: (codigo: string) => string | undefined
  readonly save: (codigo: string, corpo: { readonly marcas: MarcaLida[]; readonly substituir: boolean }) => Promise<unknown>
  /** As marcas de cada folha lida, as mesmas que a fila de envio lê: a conferência põe nelas as marcas conferidas, e "Usar a nova" manda estas. */
  readonly marcas: Map<string, MarcaLida[]>
  /** As folhas com um `PUT` da conferência ou da troca no ar: uma leitura nova delas espera, para não trocar as marcas debaixo do envio. */
  readonly gravando: Set<string>
  /** Se a linha da folha está no estado `diferente`: a API recusou a leitura com outras marcas e o professor ainda não escolheu. */
  readonly estaDiferente: (codigo: string) => boolean
  /** A linha da folha, no estado novo, no lugar em que ela já estava. */
  readonly pousar: (codigo: string, nome: string, estado: 'lida' | 'mantida' | 'diferente' | 'fora_da_prova') => void
  /** A fila de envio esquece a folha: o estado dela (`diferente`) não volta a mexer na linha. */
  readonly esquecerNaFila: (codigo: string) => void
  readonly encerrada: () => boolean
  readonly notificar: () => void
}

export interface TrocasDaLeitura {
  /** O `LEITURA_DIFERENTE` leva as marcas que já estão gravadas: guardá-las é o que permite pôr as duas leituras lado a lado. */
  readonly guardarAnterior: (codigo: string, erro: unknown) => void
  readonly duasLeituras: (codigo: string) => DuasLeiturasDaFolha | undefined
  readonly usarANova: (codigo: string) => Promise<DesfechoDaTroca>
  readonly ficarComAAnterior: (codigo: string) => void
  readonly clear: () => void
}

/** As duas leituras de uma folha que a API recusou: a anterior (a do servidor) e a nova (a da foto, na memória). Escolher a nova manda o mesmo corpo com `substituir`; ficar com a anterior não manda nada. */
export function createTrocas(contexto: ContextoDaConferencia): TrocasDaLeitura {
  /** As marcas que a API já tinha quando recusou a folha com `LEITURA_DIFERENTE`, na posição do caderno. */
  const anteriores = new Map<string, readonly MarcaGravada[]>()
  return {
    guardarAnterior: (codigo, erro) => {
      if (erro instanceof ApiError && erro.codigo === ErrorCode.LEITURA_DIFERENTE && erro.marcas !== undefined) anteriores.set(codigo, erro.marcas)
    },
    duasLeituras: (codigo) => {
      const anterior = anteriores.get(codigo)
      const nova = contexto.marcas.get(codigo)
      const nome = contexto.nomeDaFolha(codigo)
      if (anterior === undefined || nova === undefined || nome === undefined || !contexto.estaDiferente(codigo)) return undefined
      return { codigo, nome, anterior, nova: nova.map(({ posicao, marca }) => ({ posicao, marca })) }
    },
    usarANova: async (codigo) => {
      const marcas = contexto.marcas.get(codigo)
      const nome = contexto.nomeDaFolha(codigo)
      if (contexto.encerrada() || marcas === undefined || nome === undefined || contexto.gravando.has(codigo) || !contexto.estaDiferente(codigo)) return 'descartada'
      contexto.gravando.add(codigo)
      try {
        await contexto.save(codigo, { marcas, substituir: true })
      } catch (erro) {
        if (contexto.encerrada()) return 'descartada'
        if (desfechoDoErro(erro) !== 'fora_da_prova') return 'erro'
        contexto.esquecerNaFila(codigo)
        contexto.pousar(codigo, nome, 'fora_da_prova')
        return 'fora_da_prova'
      } finally {
        contexto.gravando.delete(codigo)
      }
      if (contexto.encerrada()) return 'descartada'
      // A fila ainda lembra o `diferente` desta folha, e na próxima mudança de qualquer folha ela o devolveria à linha: sai da fila antes de a linha ficar "Lida".
      contexto.esquecerNaFila(codigo)
      anteriores.delete(codigo)
      contexto.pousar(codigo, nome, 'lida')
      return 'enviada'
    },
    ficarComAAnterior: (codigo) => {
      const nome = contexto.nomeDaFolha(codigo)
      if (contexto.encerrada() || nome === undefined || !contexto.estaDiferente(codigo)) return
      contexto.esquecerNaFila(codigo)
      anteriores.delete(codigo)
      contexto.marcas.delete(codigo)
      contexto.pousar(codigo, nome, 'mantida')
    },
    clear: () => anteriores.clear(),
  }
}

export interface ConferenciasDaLeitura {
  /** A folha com dúvida entra na memória (e a que já estava, sai). Devolve quantas questões esperam a escolha. */
  readonly guardar: (codigo: string, questoes: readonly QuestaoLida[]) => number
  /** A folha sem dúvida (ou lida de novo sem ela) não espera mais nada. */
  readonly largar: (codigo: string) => void
  readonly conferencia: (codigo: string) => ConferenciaDaFolha | undefined
  readonly confirmar: (codigo: string, posicao: number, marca: MarcaDaFolha) => Promise<DesfechoDaConfirmacao>
  readonly clear: () => void
}

/** O que a folha com dúvida guarda **só na memória da página** até a conferência acabar (16.0): as questões sem o recorte, o que falta resolver, a escolha de cada uma e o recorte das que faltam. Nunca vai ao armazenamento, à URL nem à API. */
interface Pendente {
  readonly questoes: readonly QuestaoLida[]
  /** As posições em dúvida que o professor ainda não resolveu, na ordem do caderno. A primeira é a que a conferência mostra. */
  readonly faltam: number[]
  readonly total: number
  readonly escolhas: Map<number, MarcaDaFolha>
  /** O recorte de cada questão que falta: sai da memória na hora em que a questão é resolvida, e a última sai com a folha gravada. */
  readonly recortes: Map<number, ImagemRgba>
}

/** A folha com dúvida na memória: o recorte vai para o seu próprio mapa, e a lista de questões fica sem ele. */
function pendenteDe(questoes: readonly QuestaoLida[]): Pendente {
  const recortes = new Map<number, ImagemRgba>()
  const faltam: number[] = []
  const semRecorte = questoes.map(({ recorte, ...resto }) => {
    if (resto.leitura.resultado === 'conferencia') {
      faltam.push(resto.posicao)
      if (recorte !== undefined) recortes.set(resto.posicao, recorte)
    }
    return resto
  })
  return { questoes: semRecorte, faltam, total: faltam.length, escolhas: new Map(), recortes }
}

/** A conferência da folha com dúvida: uma questão por vez, e só a última sobe a folha, na hora e sem a fila (o erro volta a quem confirmou). */
export function createConferencias(contexto: ContextoDaConferencia, guardarAnterior: TrocasDaLeitura['guardarAnterior']): ConferenciasDaLeitura {
  const pendentes = new Map<string, Pendente>()

  /** O erro de gravar a conferência: a folha com outras marcas ou fora da prova sai da conferência (a linha diz o que houve); o resto fica, e o professor confirma de novo. */
  function desfechoDoErroDaConferencia(codigo: string, nome: string, erro: unknown): DesfechoDaConfirmacao {
    if (contexto.encerrada()) return 'descartada'
    guardarAnterior(codigo, erro)
    const desfecho = desfechoDoErro(erro)
    if (desfecho !== 'diferente' && desfecho !== 'fora_da_prova') return 'erro'
    pendentes.delete(codigo)
    contexto.pousar(codigo, nome, desfecho)
    return desfecho
  }

  /** A última questão em dúvida foi escolhida: a folha inteira sobe agora, com `conferida: true` só nas que o professor resolveu. */
  async function send(codigo: string, nome: string, pendente: Pendente): Promise<DesfechoDaConfirmacao> {
    const marcas = marcasConferidas(pendente.questoes, pendente.escolhas)
    if (marcas === undefined) throw new InvariantException('folha conferida sem escolha em todas as dúvidas')
    contexto.marcas.set(codigo, marcas)
    contexto.gravando.add(codigo)
    try {
      await contexto.save(codigo, { marcas, substituir: false })
    } catch (erro) {
      return desfechoDoErroDaConferencia(codigo, nome, erro)
    } finally {
      contexto.gravando.delete(codigo)
    }
    if (contexto.encerrada()) return 'descartada'
    pendentes.delete(codigo)
    contexto.pousar(codigo, nome, 'lida')
    return 'enviada'
  }

  return {
    guardar: (codigo, questoes) => {
      const pendente = pendenteDe(questoes)
      pendentes.set(codigo, pendente)
      // As marcas da leitura anterior desta folha (sem dúvida) não valem mais: a que vale é a que a conferência vai montar.
      contexto.marcas.delete(codigo)
      return pendente.total
    },
    largar: (codigo) => void pendentes.delete(codigo),
    conferencia: (codigo) => {
      const pendente = pendentes.get(codigo)
      const nome = contexto.nomeDaFolha(codigo)
      const posicao = pendente?.faltam[0]
      if (pendente === undefined || nome === undefined || posicao === undefined) return undefined
      return { codigo, nome, posicao, ordem: pendente.total - pendente.faltam.length + 1, total: pendente.total, recorte: pendente.recortes.get(posicao) }
    },
    confirmar: async (codigo, posicao, marca) => {
      const pendente = pendentes.get(codigo)
      const nome = contexto.nomeDaFolha(codigo)
      // Só a questão que a conferência mostra (a primeira que falta), e só com o recorte à vista: a escolha sem ver não vale (D56).
      if (contexto.encerrada() || pendente === undefined || nome === undefined || contexto.gravando.has(codigo) || pendente.faltam[0] !== posicao || !pendente.recortes.has(posicao)) return 'descartada'
      pendente.escolhas.set(posicao, marca)
      if (pendente.faltam.length > 1) {
        pendente.faltam.shift()
        pendente.recortes.delete(posicao)
        contexto.notificar()
        return 'seguinte'
      }
      return send(codigo, nome, pendente)
    },
    clear: () => pendentes.clear(),
  }
}
