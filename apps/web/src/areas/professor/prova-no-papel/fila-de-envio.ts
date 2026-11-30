import { ErrorCode } from '@educa/shared'
import { ApiError } from '../../../api/client'

/**
 * A fila de envio das folhas lidas (prova-no-papel, 15.0; RF13; Tech Spec §5, "Quando falha", e §7c): **só na memória**, nada vai ao armazenamento do navegador (RF6). A regra é daqui e é pura: o que a tela lê e como ela fala com a rede
 * entram por `send`, e o relógio, por `agendar`, como em `areas/aluno/fila-de-respostas.ts`.
 *
 * - **No máximo `ENVIOS_AO_MESMO_TEMPO` `PUT` no ar** (regra 80, item 3): dez folhas com a API lenta não viram dez pedidos juntos.
 * - **Falha que passa sozinha** (a API fora, o `503`, o `429`, o prazo estourado) **recua**: 10 s, dobrando até 60 s, com variação de ±20% para a sala inteira não voltar junta (regra 80, item 6). A folha fica
 *   "não enviada" e sai de novo sozinha, com a página aberta; fechada a página, lê-se de novo.
 * - Falha que não passa (a folha que não é desta prova, a leitura diferente, a recusa) **não tenta de novo**: o desfecho vai à tela.
 * - **A chave é a folha** (o código lido): o resultado de um envio atrasado marca a linha dele, e nunca a última. A folha que já espera ou já está no ar não entra de novo.
 * - **`stop` encerra tudo**: o relógio cai, nenhum envio sai depois e o resultado dos que estavam no ar é descartado (a segunda pessoa na mesma aba não herda nem manda nada da anterior).
 */
export const ENVIOS_AO_MESMO_TEMPO = 4
export const ESPERA_INICIAL_MS = 10_000
export const ESPERA_MAXIMA_MS = 60_000
/** A variação da espera: de 80% a 120% do intervalo. */
export const VARIACAO_DA_ESPERA = 0.2

export type EstadoDoEnvio = 'esperando' | 'enviando' | 'recuando' | 'enviada' | 'diferente' | 'fora_da_prova' | 'recusada'

/** O que a tela faz com o erro de um envio: tentar de novo sozinha, ou mostrar o desfecho. */
export type DesfechoDoErro = 'recuar' | 'diferente' | 'fora_da_prova' | 'recusada'

const CODIGOS_QUE_PASSAM_SOZINHOS: ReadonlySet<ErrorCode> = new Set([ErrorCode.LIMITE_EXCEDIDO, ErrorCode.INDISPONIVEL_TENTE_DE_NOVO, ErrorCode.TEMPO_ESGOTADO])

/** Pelo código tipado, nunca pelo status nem pela mensagem (regra 00, item 9). O erro que não é da API (a rede caiu antes do `fetch`) passa sozinho. */
export function desfechoDoErro(erro: unknown): DesfechoDoErro {
  if (!(erro instanceof ApiError)) return 'recuar'
  if (erro.codigo === ErrorCode.LEITURA_DIFERENTE) return 'diferente'
  if (erro.codigo === ErrorCode.FOLHA_NAO_E_DESTA_PROVA) return 'fora_da_prova'
  return CODIGOS_QUE_PASSAM_SOZINHOS.has(erro.codigo) ? 'recuar' : 'recusada'
}

/**
 * Quanto esperar depois da `falhas`-ésima falha seguida (de 1): 10, 20, 40, 60, 60 s, cada um com variação de ±20% sorteada (`sortear` de 0 a 1; o teste fixa a semente). O teto de 60 s vale
 * **antes** da variação: o intervalo mais longo é 72 s, e o mais curto, 8 s.
 */
export function esperaDoRecuo(falhas: number, sortear: () => number): number {
  const base = Math.min(ESPERA_INICIAL_MS * 2 ** (falhas - 1), ESPERA_MAXIMA_MS)
  return Math.round(base * (1 + (sortear() * 2 - 1) * VARIACAO_DA_ESPERA))
}

export interface FilaDeEnvio {
  /** A folha vai para a fila, com a contagem de falhas zerada. Sem efeito se ela já espera ou já está no ar. */
  readonly enfileirar: (chave: string) => void
  readonly estadoDe: (chave: string) => EstadoDoEnvio | undefined
  /** A folha que não vai mais sair (lida de novo, agora em conferência): o recuo dela cai e o estado some. Só para a que não espera nem está no ar: quem chama confere. */
  readonly descartar: (chave: string) => void
  /** Quantas folhas estão no ar agora. */
  readonly noAr: () => number
  readonly assinar: (ouvinte: () => void) => () => void
  readonly stop: () => void
}

interface PartesDaFila {
  /** Manda uma folha e resolve se ela foi gravada. Quem a monta lê as marcas da folha **na hora do envio**. */
  readonly send: (chave: string) => Promise<void>
  /** Chama a função depois da espera; devolve o cancelamento. Em produção, `setTimeout`; no teste, um relógio que o teste adianta. */
  readonly agendar?: (funcao: () => void, esperaMs: number) => () => void
  /** O sorteio de 0 a 1 da variação (`Math.random` em produção); o teste fixa o que quer. */
  readonly sortear?: () => number
}

function agendarNoRelogio(funcao: () => void, esperaMs: number): () => void {
  const relogio = setTimeout(funcao, esperaMs)
  return () => clearTimeout(relogio)
}

export function createFilaDeEnvio({ send, agendar = agendarNoRelogio, sortear = Math.random }: PartesDaFila): FilaDeEnvio {
  const estados = new Map<string, EstadoDoEnvio>()
  const falhasSeguidas = new Map<string, number>()
  const esperas = new Map<string, () => void>()
  const ouvintes = new Set<() => void>()
  const vez: string[] = []
  let noAr = 0
  let parada = false

  /** O recuo da folha cai (o relógio cancelado) e a conta de falhas dela zera. */
  function largarORecuo(chave: string): void {
    esperas.get(chave)?.()
    esperas.delete(chave)
    falhasSeguidas.delete(chave)
  }

  function mudar(chave: string, estado: EstadoDoEnvio): void {
    estados.set(chave, estado)
    for (const ouvinte of ouvintes) ouvinte()
  }

  function bombear(): void {
    while (!parada && noAr < ENVIOS_AO_MESMO_TEMPO) {
      const chave = vez.shift()
      if (chave === undefined) return
      noAr += 1
      mudar(chave, 'enviando')
      send(chave).then(() => terminar(chave, 'enviada'), (erro: unknown) => falhar(chave, erro))
    }
  }

  function terminar(chave: string, estado: EstadoDoEnvio): void {
    noAr -= 1
    if (parada) return
    mudar(chave, estado)
    bombear()
  }

  function falhar(chave: string, erro: unknown): void {
    const desfecho = desfechoDoErro(erro)
    if (desfecho !== 'recuar') return terminar(chave, desfecho)
    noAr -= 1
    if (parada) return
    const falhas = (falhasSeguidas.get(chave) ?? 0) + 1
    falhasSeguidas.set(chave, falhas)
    mudar(chave, 'recuando')
    esperas.set(
      chave,
      agendar(() => {
        esperas.delete(chave)
        vez.push(chave)
        mudar(chave, 'esperando')
        bombear()
      }, esperaDoRecuo(falhas, sortear)),
    )
    bombear()
  }

  return {
    enfileirar: (chave) => {
      if (parada) return
      const estado = estados.get(chave)
      if (estado === 'esperando' || estado === 'enviando') return
      // A folha que recuava e foi lida de novo não espera o resto do intervalo: a leitura nova sai já, com a conta de falhas zerada.
      largarORecuo(chave)
      vez.push(chave)
      mudar(chave, 'esperando')
      bombear()
    },
    descartar: (chave) => {
      largarORecuo(chave)
      estados.delete(chave)
    },
    estadoDe: (chave) => estados.get(chave),
    noAr: () => noAr,
    assinar: (ouvinte) => {
      ouvintes.add(ouvinte)
      return () => void ouvintes.delete(ouvinte)
    },
    stop: () => {
      parada = true
      for (const cancelar of esperas.values()) cancelar()
      esperas.clear()
      vez.length = 0
    },
  }
}
