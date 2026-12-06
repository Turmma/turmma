import { countCaracteres, ErrorCode, type DiscursivaDaProva } from '@educa/shared'
import type { TempoLido } from '../../../api/atividades-do-aluno'
import { estourouNoCliente } from '../../../api/client'
import { codigoDoErro } from '../../../api/ciclo-de-execucao'
import { esquecerEspelhosDeOutroDono, readTextosDoEspelho, saveTextosDoEspelho } from '../../../api/espelho-da-fila'
import { formatQuantity } from '../../../format'
import { milissegundosQueFaltam, type ContagemDosTextos, type MarcaDaQuestao } from '../atividade'
import { esperaAntesDeTentar, esperaNaVoltaDaRede } from '../respostas'

/**
 * O texto da discursiva e da redação do lado do aluno (discursiva-e-redacao, 12.0; RF8, RF9; regra 80, item 6; Tech Spec §5.3 e §7). **Aqui mora a regra, sem tela**: quando o texto vai ao servidor, o que a tela diz dele e o que o
 * espelho guarda. A rede e o relógio são injetados, e `fila-de-respostas.ts` os liga.
 *
 * - **A cadência** (§5.3): a cada pausa de 3 s **desde que a gravação anterior tenha 10 s ou mais** (a pausa que chega antes espera o intervalo), e, digitando sem parar, a cada 10 s: no máximo 6 por minuto, em qualquer jeito de escrever; no último
 *   minuto da janela, **pelo relógio do servidor**, a cada 5 s; e **na hora**, sem olhar o intervalo, ao sair do item, ao enviar, no `pagehide`, no `visibilitychange` e ao tentar de novo. **Depois de uma falha que passa sozinha, nem a pausa nem o
 *   intervalo mandam antes de o recuo vencer**: quem segue digitando só atualiza o texto que o recuo vai mandar. O espelho recebe o texto a cada segundo de pausa e, de novo, antes de cada gravação.
 * - **Cada alteração leva a sua `sequencia`**, `max(a que esta janela conhece, a que o servidor confirmou) + 1`, e o banco só grava a maior. A resposta com `sequencia` maior que a mandada é de outra janela: o texto dela é relido, a tela
 *   avisa, e **nunca diz "Resposta salva"** sobre ele.
 * - **"Resposta salva" é só do que o servidor confirmou.** A falha que não diz se gravou ("pode ter gravado") deixa o texto na tela e no espelho, e a tela repete com recuo: a mesma `sequencia` e o upsert do servidor tornam a repetição inofensiva.
 * - **A IA não lê nada daqui** (D55): o texto vai ao servidor, e a gravação não passa por modelo nenhum.
 */

/** Parou de digitar por tanto tempo: grava. */
export const PAUSA_PARA_GRAVAR_MS = 3_000
/** O espelho recebe o texto a cada segundo de pausa, antes da gravação. */
export const PAUSA_PARA_O_ESPELHO_MS = 1_000
/** Digitando sem parar, ou parando e voltando, grava no mínimo a cada tanto desde a gravação anterior: no máximo 6 por minuto. */
export const INTERVALO_DIGITANDO_MS = 10_000
/** No último minuto da janela, a cada tanto. */
export const INTERVALO_NO_ULTIMO_MINUTO_MS = 5_000
/** O último minuto da janela, pelo relógio do servidor. */
export const ULTIMO_MINUTO_MS = 60_000

/** O intervalo máximo entre gravações de quem digita sem parar, dado quanto falta para o limite pelo relógio do servidor (`undefined`: a atividade não tem limite). */
export function intervaloDaGravacao(faltaMs: number | undefined): number {
  return faltaMs !== undefined && faltaMs <= ULTIMO_MINUTO_MS ? INTERVALO_NO_ULTIMO_MINUTO_MS : INTERVALO_DIGITANDO_MS
}

/**
 * O texto cabe no limite, contado por **pontos de código** (`countCaracteres`, a mesma função que a API usa): o emoji conta 1, e o 1.501º caractere não entra. O `maxLength` do campo conta unidades UTF-16, o dobro no pior caso, e
 * por isso só a função decide.
 */
export function limitarOTexto(texto: string, limite: number): string {
  if (countCaracteres(texto) <= limite) return texto
  return Array.from(texto).slice(0, limite).join('')
}

/** O que o contador diz: quanto falta para o limite, em caracteres, ou que o limite chegou. */
export function textoDoContador(texto: string, limite: number): string {
  const faltam = Math.max(0, limite - countCaracteres(texto))
  if (faltam === 0) return `Você chegou ao limite de ${formatQuantity(limite, 'caractere', 'caracteres')}.`
  return `${faltam === 1 ? 'Falta' : 'Faltam'} ${formatQuantity(faltam, 'caractere', 'caracteres')}`
}

/** Resposta em branco é a que não tem nenhum caractere além de espaço, tabulação e quebra de linha (Tech Spec §3). */
export function textoEmBranco(texto: string): boolean {
  return !/\S/.test(texto)
}

/**
 * - `passageira`: a rede caiu ou a API não respondeu, e **pode ter gravado**. A tela tenta de novo sozinha.
 * - `tempo_pode_ter_acabado`: o servidor disse `TEMPO_ESGOTADO`, e pelo relógio do servidor ainda sobra tempo (o mesmo código vem do prazo do banco): vale o último texto salvo, e a tela tenta de novo.
 * - `tempo_acabou`: `TEMPO_ESGOTADO` com o limite vencido pelo relógio do servidor. Recusa definitiva: o texto sai do espelho e nada é reenviado.
 * - `encerrada`: o professor encerrou, ou a tentativa foi enviada. Recusa definitiva.
 * - `recusada`: o servidor recusou por outro motivo que não passa com o tempo. A fila para, e o texto novo tenta de novo.
 */
export type FalhaDoTexto = 'passageira' | 'tempo_pode_ter_acabado' | 'tempo_acabou' | 'encerrada' | 'recusada'

export interface EstadoDoTexto {
  readonly texto: string
  /** A ordem do texto que está na tela: cada alteração sobe uma. */
  readonly sequencia: number
  /** A maior `sequencia` que o servidor confirmou (0: nada). */
  readonly confirmada: number
  readonly falha: FalhaDoTexto | undefined
  /** Quantas falhas seguidas: é o que espaça a tentativa seguinte. */
  readonly tentativas: number
  /** O servidor ficou com um texto mais novo, de outra janela, e a tela o adotou: o aviso fica até a próxima digitação. */
  readonly alterada: boolean
}

/** Por número da questão. Só entra o item que a tela já leu ou o aluno já tocou. */
export type EstadoDosTextos = Readonly<Record<number, EstadoDoTexto>>

export const TEXTOS_VAZIOS: EstadoDosTextos = {}

/** A falha que não passa com o tempo: nada é reenviado, e o texto não fica no espelho. */
export function falhaDefinitivaDoTexto(item: Pick<EstadoDoTexto, 'falha'>): boolean {
  return item.falha === 'encerrada' || item.falha === 'tempo_acabou'
}

/** O que a tela mostra e o que o espelho guarda: o texto que o servidor ainda não confirmou. */
export function naoConfirmado(item: Pick<EstadoDoTexto, 'sequencia' | 'confirmada'>): boolean {
  return item.sequencia > item.confirmada
}

/** Quantos textos o servidor ainda não confirmou: com eles pendentes, a atividade não é enviada e a lista de tarefas avisa. */
export function textosNaoSalvos(textos: EstadoDosTextos): number {
  return Object.values(textos).filter(naoConfirmado).length
}

/** Quantos textos têm confirmação do servidor (contam como "Salvo" na faixa da prova). */
export function textosSalvos(textos: EstadoDosTextos): number {
  return Object.values(textos).filter((item) => !naoConfirmado(item) && (item.confirmada > 0 || !textoEmBranco(item.texto))).length
}

/** O texto que a tela mostra de uma discursiva: o desta janela, e, antes de ela ter lido ou tocado, o que o servidor devolveu na prova. */
export function textoDaDiscursiva(discursiva: Pick<DiscursivaDaProva, 'numero' | 'texto'>, textos: EstadoDosTextos): string {
  return textos[discursiva.numero]?.texto ?? discursiva.texto
}

/** O que as discursivas somam à contagem de respostas da atividade. Em branco é o texto sem nenhum caractere além de espaço. */
export function contagemDosTextos(discursivas: readonly Pick<DiscursivaDaProva, 'numero' | 'texto'>[] | undefined, textos: EstadoDosTextos): ContagemDosTextos {
  const lidas = discursivas ?? []
  return { itens: lidas.length, respondidas: lidas.filter((discursiva) => !textoEmBranco(textoDaDiscursiva(discursiva, textos))).length, naoSalvas: textosNaoSalvos(textos) }
}

/** O que a tela diz depois de a atividade acabar com texto que o servidor não chegou a confirmar: vale o último texto salvo. `undefined` se nada ficou para trás. */
export function avisoDeTextosPerdidos(textos: EstadoDosTextos): string | undefined {
  const perdidos = Object.entries(textos)
    .filter(([, item]) => naoConfirmado(item) && falhaDefinitivaDoTexto(item))
    .map(([numero]) => Number(numero))
    .sort((a, b) => a - b)
  if (perdidos.length === 0) return undefined
  const quais = perdidos.length === 1 ? `o texto da questão ${String(perdidos[0])}` : `os textos das questões ${perdidos.slice(0, -1).join(', ')} e ${String(perdidos.at(-1))}`
  return `A atividade acabou antes de ${quais} ${perdidos.length === 1 ? 'ser salvo' : 'serem salvos'}. Vale o último texto salvo.`
}

/** Algum texto parou numa falha que passa sozinha: a prova diz "sem conexão". */
export function algumTextoSemConexao(textos: EstadoDosTextos): boolean {
  return Object.values(textos).some((item) => item.falha === 'passageira' || item.falha === 'tempo_pode_ter_acabado')
}

/**
 * Como está o texto, no mesmo vocabulário da escolha de alternativa:
 * - `salva`: o servidor confirmou **este** texto. Só aí a tela diz "Resposta salva", e nunca com o aviso de outra janela.
 * - `salvando`: há texto que o servidor ainda não confirmou.
 * - `nao_salva`: a gravação falhou; o texto continua na tela.
 */
export function marcaDoTexto(item: EstadoDoTexto | undefined): MarcaDaQuestao {
  if (item === undefined) return 'sem_resposta'
  if (item.falha !== undefined) return 'nao_salva'
  if (naoConfirmado(item)) return 'salvando'
  if (item.alterada) return 'sem_resposta'
  return item.confirmada > 0 || !textoEmBranco(item.texto) ? 'salva' : 'sem_resposta'
}

export const TEXTO_DA_MARCA_DO_TEXTO: Readonly<Record<MarcaDaQuestao, string>> = {
  sem_resposta: '',
  salvando: 'Salvando o texto…',
  salva: 'Resposta salva',
  nao_salva: '',
}

/** O que a tela diz de cada falha. O texto continua na tela em todas, menos onde a frase diz que o servidor o recusou. */
export const TEXTO_DA_FALHA_DO_TEXTO: Readonly<Record<FalhaDoTexto, string>> = {
  passageira: 'Não foi possível confirmar agora se o texto foi salvo, e ele pode ter sido. O texto continua aqui, e a tela tenta de novo sozinha.',
  tempo_pode_ter_acabado: 'Este texto ainda não foi salvo: o servidor demorou ou o tempo pode ter acabado. Vale o último texto salvo. A tela tenta de novo sozinha.',
  tempo_acabou: 'O tempo acabou antes de este texto ser salvo. Vale o último texto salvo.',
  encerrada: 'A atividade foi encerrada antes de este texto ser salvo. Vale o último texto salvo.',
  recusada: 'Não foi possível salvar este texto. Chame quem dá a aula.',
}

/** A conta do `TEMPO_ESGOTADO`, que a API manda também quando o banco estoura o prazo dele: só é recusa definitiva com o limite vencido pelo relógio do servidor. */
export function falhaDoTexto(codigo: ErrorCode, estourouAqui: boolean, faltaMs: number | undefined): FalhaDoTexto {
  if (codigo === ErrorCode.ATIVIDADE_ENCERRADA) return 'encerrada'
  if (codigo === ErrorCode.TEMPO_ESGOTADO && !estourouAqui) return faltaMs !== undefined && faltaMs <= 0 ? 'tempo_acabou' : 'tempo_pode_ter_acabado'
  if (codigo === ErrorCode.NAO_ENCONTRADO || codigo === ErrorCode.ENTRADA_INVALIDA || codigo === ErrorCode.TEXTO_ACIMA_DO_LIMITE) return 'recusada'
  return 'passageira'
}

/** O que a prova lê do servidor de cada discursiva: o texto salvo e a `sequencia` (nula quando nada foi salvo). */
export type LeituraDoTexto = Pick<DiscursivaDaProva, 'numero' | 'texto' | 'sequencia'>

export interface GravadorDeTexto {
  readonly read: () => EstadoDosTextos
  readonly assinar: (ouvinte: () => void) => () => void
  /** O aluno digitou: o texto novo ganha a `sequencia` seguinte, e a gravação e o espelho são agendados. */
  readonly digitar: (numero: number, texto: string) => void
  /** Saiu do campo ou do item: grava na hora, sem esperar a pausa nem o intervalo. */
  readonly sair: (numero: number) => void
  /** Enviar, `pagehide`, `visibilitychange` e "Sair da prova": grava na hora tudo o que o servidor não confirmou. */
  readonly flushTodos: () => void
  /** A prova foi lida, ou o cache acertado: o que o servidor tem de mais novo que esta janela é adotado, com o aviso se o texto mudou. */
  readonly adotar: (lidas: readonly LeituraDoTexto[]) => void
  /** Tenta agora, sem esperar o recuo: a sessão voltou, ou o aluno pediu ("Tentar salvar agora"). */
  readonly tryAgora: () => void
  /** A rede voltou: cada texto espera um sorteio de 0 a 5 s antes de tentar, e a sala inteira não reenvia no mesmo segundo. */
  readonly redeVoltou: () => void
  /** Traz de volta o texto que o espelho guardou (o F5, a sessão vencida), só se o dono é quem está na sessão agora. */
  readonly hidratar: () => void
  /** O tempo lido pela tela de foco: o relógio do servidor, de que a cadência do último minuto depende. */
  readonly usarTempo: (tempo: TempoLido | undefined) => void
  /** A sessão acabou ou mudou de dono: nada mais sai, e o que estava na memória é esquecido. O espelho não é tocado aqui. */
  readonly stop: () => void
}

interface PartesDoGravador {
  readonly save: (numero: number, texto: string, sequencia: number) => Promise<{ readonly sequencia: number }>
  /** O servidor confirmou **este** texto: a tela acerta a prova em cache, de onde se lê o que já foi salvo. */
  readonly aoSalvar: (salvo: { readonly numero: number; readonly texto: string; readonly sequencia: number }) => void
  /** O servidor ficou com texto mais novo, de outra janela: a tela relê a prova. */
  readonly aoAlterada: (numero: number) => void
  /** Chama a função depois da espera; devolve o cancelamento. No teste, um relógio que o teste adianta. */
  readonly agendar?: (funcao: () => void, esperaMs: number) => () => void
  /** O sorteio de 0 a 1 da volta da rede (`Math.random` em produção). */
  readonly sortear?: () => number
  /** O relógio do computador, que o desvio do servidor corrige (`Date.now` em produção). */
  readonly agora?: () => number
  readonly espelho?: { readonly atividade: string; readonly dono: () => string | undefined }
}

function agendarNoRelogio(funcao: () => void, esperaMs: number): () => void {
  const relogio = setTimeout(funcao, esperaMs)
  return () => clearTimeout(relogio)
}

/** Os quatro relógios de cada texto: a pausa que grava, o intervalo de quem digita sem parar, o espelho e o recuo da falha. */
type Clock = 'pausa' | 'espera' | 'espelho' | 'recuo'
const TODOS_OS_RELOGIOS: readonly Clock[] = ['pausa', 'espera', 'espelho', 'recuo']

/** O texto que a prova leu do servidor vira o estado de partida: confirmado, sem falha. */
function estadoLido(lida: LeituraDoTexto, alterada: boolean): EstadoDoTexto {
  const sequencia = lida.sequencia ?? 0
  return { texto: lida.texto, sequencia, confirmada: sequencia, falha: undefined, tentativas: 0, alterada }
}

class GravadorDoTexto implements GravadorDeTexto {
  #estado: EstadoDosTextos = TEXTOS_VAZIOS
  #parada = false
  #tempo: TempoLido | undefined
  readonly #ouvintes = new Set<() => void>()
  readonly #relogios = new Map<string, () => void>()
  readonly #noAr = new Set<number>()
  readonly #pedidos = new Set<number>()
  /** Quando cada texto saiu pela última vez: a pausa que chega antes do intervalo espera. */
  readonly #ultimoEnvio = new Map<number, number>()
  readonly #partes: PartesDoGravador

  constructor(partes: PartesDoGravador) {
    this.#partes = partes
  }

  readonly read = (): EstadoDosTextos => this.#estado

  readonly assinar = (ouvinte: () => void): (() => void) => {
    this.#ouvintes.add(ouvinte)
    return () => {
      this.#ouvintes.delete(ouvinte)
    }
  }

  readonly usarTempo = (tempo: TempoLido | undefined): void => {
    this.#tempo = tempo
    this.#desfazerOTempoAcabado()
  }

  readonly digitar = (numero: number, texto: string): void => {
    const atual = this.#estado[numero]
    if (this.#parada || atual === undefined || atual.texto === texto || falhaDefinitivaDoTexto(atual)) return
    // O texto novo depois de uma recusa tenta de novo; a falha que passa sozinha segue com o recuo dela (a pausa e o intervalo não mandam antes dele: `#aoVencerAPausa`).
    const recomeco = atual.falha === 'recusada' ? { falha: undefined, tentativas: 0 } : {}
    this.#publish({ ...this.#estado, [numero]: { ...atual, ...recomeco, texto, sequencia: Math.max(atual.sequencia, atual.confirmada) + 1, alterada: false } })
    this.#agendarDoTexto(numero)
  }

  readonly sair = (numero: number): void => this.#flush(numero)

  readonly flushTodos = (): void => {
    for (const numero of Object.keys(this.#estado).map(Number)) this.#flush(numero)
  }

  readonly adotar = (lidas: readonly LeituraDoTexto[]): void => {
    if (this.#parada) return
    let novo = this.#estado
    for (const lida of lidas) {
      const sequencia = lida.sequencia ?? 0
      const atual = novo[lida.numero]
      if (atual === undefined) novo = { ...novo, [lida.numero]: estadoLido(lida, false) }
      // O servidor tem texto mais novo que o desta janela, escrito em outra: ele é adotado, com o aviso.
      else if (sequencia > atual.sequencia) novo = { ...novo, [lida.numero]: estadoLido(lida, true) }
      // O servidor tem exatamente o texto desta janela: ele está salvo, e a falha que parou na rede, ou no tempo, não vale mais. Com uma `sequencia` menor, só a confirmada sobe, e a falha fica.
      else if (sequencia > atual.confirmada) novo = { ...novo, [lida.numero]: { ...atual, confirmada: sequencia, ...(sequencia === atual.sequencia ? { falha: undefined, tentativas: 0 } : {}) } }
    }
    this.#publish(novo)
  }

  readonly tryAgora = (): void => {
    for (const numero of this.#aTentar()) this.#flush(numero)
  }

  readonly redeVoltou = (): void => {
    if (this.#parada) return
    const sortear = this.#partes.sortear ?? Math.random
    for (const numero of this.#aTentar()) this.#armar('recuo', numero, () => this.#flush(numero), esperaNaVoltaDaRede(sortear))
  }

  readonly hidratar = (): void => {
    const espelho = this.#partes.espelho
    if (this.#parada || espelho === undefined) return
    const dono = espelho.dono()
    if (dono === undefined) return
    // Quem sentou depois não herda, nem deixa ao alcance, o texto da pessoa anterior.
    esquecerEspelhosDeOutroDono(dono)
    let novo = this.#estado
    const voltaram: number[] = []
    for (const guardado of readTextosDoEspelho(dono, espelho.atividade)) {
      const atual = novo[guardado.numero]
      // O que o servidor já tem com `sequencia` igual ou maior (a leitura da prova chegou primeiro) vale mais que a cópia do espelho: ela perderia de qualquer jeito.
      if (atual !== undefined && guardado.sequencia <= Math.max(atual.sequencia, atual.confirmada)) continue
      novo = { ...novo, [guardado.numero]: { texto: guardado.texto, sequencia: guardado.sequencia, confirmada: atual?.confirmada ?? 0, falha: undefined, tentativas: 0, alterada: false } }
      voltaram.push(guardado.numero)
    }
    this.#publish(novo)
    this.#refletir()
    for (const numero of voltaram) this.#flush(numero)
  }

  readonly stop = (): void => {
    this.#parada = true
    for (const chave of [...this.#relogios.keys()]) this.#relogios.get(chave)?.()
    this.#relogios.clear()
    this.#noAr.clear()
    this.#pedidos.clear()
    this.#publish(TEXTOS_VAZIOS)
  }

  #agora(): number {
    return (this.#partes.agora ?? Date.now)()
  }

  #faltaMs(): number | undefined {
    return milissegundosQueFaltam(this.#tempo, (this.#partes.agora ?? Date.now)())
  }

  #publish(novo: EstadoDosTextos): void {
    if (novo === this.#estado) return
    this.#estado = novo
    for (const ouvinte of this.#ouvintes) ouvinte()
  }

  #mudar(numero: number, parte: Partial<EstadoDoTexto>): void {
    const atual = this.#estado[numero]
    if (atual !== undefined) this.#publish({ ...this.#estado, [numero]: { ...atual, ...parte } })
  }

  /** O texto que o servidor ainda não confirmou vai ao espelho; o confirmado e o recusado de vez saem dele. Só com o aluno da sessão conhecido. */
  #refletir(): void {
    const espelho = this.#partes.espelho
    if (this.#parada || espelho === undefined) return
    const dono = espelho.dono()
    if (dono === undefined) return
    const pendentes = Object.entries(this.#estado)
      .filter(([, item]) => naoConfirmado(item) && !falhaDefinitivaDoTexto(item))
      .map(([numero, item]) => ({ numero: Number(numero), texto: item.texto, sequencia: item.sequencia }))
    saveTextosDoEspelho(dono, espelho.atividade, pendentes)
  }

  #armar(qual: Clock, numero: number, funcao: () => void, esperaMs: number): void {
    this.#desarmar(qual, numero)
    this.#relogios.set(`${qual}:${String(numero)}`, (this.#partes.agendar ?? agendarNoRelogio)(funcao, esperaMs))
  }

  #desarmar(qual: Clock, numero: number): void {
    const chave = `${qual}:${String(numero)}`
    this.#relogios.get(chave)?.()
    this.#relogios.delete(chave)
  }

  #agendarDoTexto(numero: number): void {
    this.#armar('pausa', numero, () => this.#aoVencerAPausa(numero), PAUSA_PARA_GRAVAR_MS)
    this.#armar('espelho', numero, () => this.#refletir(), PAUSA_PARA_O_ESPELHO_MS)
    // Sem gravação recente, o intervalo conta deste primeiro toque; com ela, do instante da gravação (`#flush`).
    if (!this.#relogios.has(`espera:${String(numero)}`)) this.#armar('espera', numero, () => this.#aoVencerAEspera(numero), intervaloDaGravacao(this.#faltaMs()))
  }

  /** Há um recuo armado para este texto (uma falha que passa sozinha, ou a rede que voltou): é ele quem manda, com o texto mais novo, e a pausa e o intervalo esperam. */
  #recuoArmado(numero: number): boolean {
    return this.#relogios.has(`recuo:${String(numero)}`)
  }

  /** Parou de digitar por 3 s: grava, **se a gravação anterior tem o intervalo inteiro**; senão, quem manda é o intervalo que ela armou. */
  #aoVencerAPausa(numero: number): void {
    if (this.#recuoArmado(numero)) return
    const ultimo = this.#ultimoEnvio.get(numero)
    if (ultimo !== undefined && this.#agora() - ultimo < intervaloDaGravacao(this.#faltaMs())) return
    this.#flush(numero)
  }

  /** O intervalo de quem digita sem parar venceu: grava, a menos que um recuo esteja armado. */
  #aoVencerAEspera(numero: number): void {
    if (this.#recuoArmado(numero)) return
    this.#flush(numero)
  }

  /** O limite andou para a frente (a extensão, o tempo da queda): o texto que o relógio do servidor tinha recusado de vez volta ao campo, ao espelho e à rede, como a escolha da fila. */
  #desfazerOTempoAcabado(): void {
    const faltaMs = this.#faltaMs()
    if (this.#parada || faltaMs === undefined || faltaMs <= 0) return
    const voltam = Object.entries(this.#estado)
      .filter(([, item]) => item.falha === 'tempo_acabou' && naoConfirmado(item))
      .map(([numero]) => Number(numero))
    if (voltam.length === 0) return
    let novo = this.#estado
    for (const numero of voltam) novo = { ...novo, [numero]: { ...novo[numero], falha: undefined, tentativas: 0 } as EstadoDoTexto }
    this.#publish(novo)
    this.#refletir()
    for (const numero of voltam) this.#flush(numero)
  }

  /** O que a rede ou o relógio ainda podem resolver: texto não confirmado, sem recusa definitiva nem recusa do servidor. */
  #aTentar(): number[] {
    return Object.entries(this.#estado)
      .filter(([, item]) => naoConfirmado(item) && !falhaDefinitivaDoTexto(item) && item.falha !== 'recusada')
      .map(([numero]) => Number(numero))
  }

  /** Manda o texto agora. Um por vez: o que chega com um no ar espera a resposta e sai logo depois. */
  #flush(numero: number): void {
    for (const qual of TODOS_OS_RELOGIOS) this.#desarmar(qual, numero)
    const item = this.#estado[numero]
    if (this.#parada || item === undefined || !naoConfirmado(item) || falhaDefinitivaDoTexto(item) || item.falha === 'recusada') return
    if (this.#noAr.has(numero)) {
      this.#pedidos.add(numero)
      return
    }
    this.#refletir()
    this.#noAr.add(numero)
    this.#ultimoEnvio.set(numero, this.#agora())
    // Quem segue digitando grava de novo 10 s depois desta gravação (5 s no último minuto): o intervalo conta dela, e não do toque seguinte, que o deslocaria a cada ciclo. Sem mais nada a gravar, o relógio vence sem fazer nada.
    this.#armar('espera', numero, () => this.#aoVencerAEspera(numero), intervaloDaGravacao(this.#faltaMs()))
    this.#partes.save(numero, item.texto, item.sequencia).then(
      (salva) => this.#aoResponder(numero, item.texto, item.sequencia, salva.sequencia),
      (erro: unknown) => this.#aoFalhar(numero, erro),
    )
  }

  #aoResponder(numero: number, texto: string, enviada: number, gravada: number): void {
    this.#noAr.delete(numero)
    const atual = this.#estado[numero]
    if (this.#parada || atual === undefined) return
    if (gravada < enviada) {
      // O servidor diz ter menos do que acabou de receber: não é confirmação. Tenta de novo.
      this.#falhar(numero, 'passageira')
      return
    }
    const confirmada = Math.max(atual.confirmada, gravada)
    if (gravada === enviada) {
      this.#partes.aoSalvar({ numero, texto, sequencia: enviada })
      this.#mudar(numero, { confirmada, falha: undefined, tentativas: 0 })
    } else if (atual.sequencia > enviada) {
      // O aluno já digitou mais, aqui: o texto novo vence, com uma `sequencia` acima da que o servidor tem.
      this.#mudar(numero, { confirmada, sequencia: Math.max(atual.sequencia, gravada + 1), falha: undefined, tentativas: 0 })
    } else {
      // Outra janela gravou depois: o texto dela é lido, a tela avisa, e este não é "salvo".
      this.#mudar(numero, { confirmada, alterada: true, falha: undefined, tentativas: 0 })
      this.#partes.aoAlterada(numero)
    }
    this.#refletir()
    if (this.#pedidos.delete(numero)) this.#flush(numero)
  }

  #aoFalhar(numero: number, erro: unknown): void {
    this.#noAr.delete(numero)
    this.#pedidos.delete(numero)
    if (this.#parada) return
    this.#falhar(numero, falhaDoTexto(codigoDoErro(erro), estourouNoCliente(erro), this.#faltaMs()))
  }

  #falhar(numero: number, falha: FalhaDoTexto): void {
    const atual = this.#estado[numero]
    if (atual === undefined) return
    this.#mudar(numero, { falha, tentativas: atual.tentativas + 1 })
    this.#refletir()
    // Só a falha que passa sozinha é tentada de novo pelo relógio; o texto fica na tela em qualquer uma delas, e no espelho até a recusa definitiva.
    if (falha === 'passageira' || falha === 'tempo_pode_ter_acabado') this.#armar('recuo', numero, () => this.#flush(numero), esperaAntesDeTentar(atual.tentativas + 1))
  }
}

export function createGravadorDeTexto(partes: PartesDoGravador): GravadorDeTexto {
  return new GravadorDoTexto(partes)
}
