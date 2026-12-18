import type { Counter, Histogram, Meter } from '@opentelemetry/api'
import { TAREFAS_DE_IA, type ChaveDeFuncao, type TarefaDeIa } from '@educa/shared'
import type { LLMConfig, ReservaConfig } from '../config/llm-config.js'
import { InvalidConfigError, type Environment } from '../config/validate-config.js'
import { currentContext } from '../context/context.js'
import { summarizeError } from '../error/summarize-error.js'
import type { LoggerBase } from '../log/logger.js'
import { LIMITES_DO_HISTOGRAMA_HTTP_S, METRICS } from '../telemetry/metrics.js'
import { systemClock, type Clock } from '../clock.js'
import type { ModelAdapter, ModelCall, ModelResponse, RepairHint } from './adapter.js'
import { FakeAdapter, type FakeAdapterOptions } from './fake-adapter.js'
import { OpenAICompatAdapter } from './openai-compat-adapter.js'
import { ResilientAdapter, type ResiliencePolicy } from './resilient-adapter.js'
import { chaveDoPreco, custoDaChamada, precoDoModelo, type ConsumoDeIa, type DestinoDoAdaptador, type OrcamentoDeIa, type RegistroDeConsumo, type TabelaDePrecos } from './consumo.js'
import { LLMError, type LLMErrorCode } from './errors.js'
import { semMarcacao } from './clean-output.js'
import { SEM_ENVIO_EXTERNO, type DeclaracaoDeSoberania, type EnvioDaChamada, type LLMProvider, type GenerationMeasurement, type GenerationRequest, type GenerationResult } from './port.js'
import { reservaElegivel, type ModeloAprovado } from './modelos-aprovados.js'
import { SEM_GASTO_ANTERIOR, type GastoAnterior, type GastoDaExecucao } from './gasto-da-execucao.js'
import { custoDoPasso, passoCabe, PRECO_TETO_POR_PERFIL, TAREFAS_SEM_MODELO_MENOR } from './limite-da-execucao.js'
import { exigirFuncaoAtiva, type SuspensaoDeFuncao } from './suspensao.js'
import type { TaskDefinition } from './task.js'
import { tokensDoPedido } from './teto-de-entrada.js'
import { PERFIS, type Perfil } from './perfis.js'
import type { LimiteDeTokens, ReservaDeTokens } from './token-limiter.js'

/** O que o provedor escreve no log: evento fixo, ids, duração. Nunca entrada, saída nem prompt (regra 20, item 9). */
export type LLMLogger = Pick<LoggerBase, 'info' | 'warn'>

export interface LLMGatewayDependencies {
  readonly adaptador: ModelAdapter
  readonly registro: RegistroDeConsumo
  readonly orcamento: OrcamentoDeIa
  readonly suspensao: SuspensaoDeFuncao
  /**
   * O gasto que a execução já tem no consumo (agentes, 8.0), lido antes da primeira chamada de cada pedido com `execucaoId`: o limite da tarefa (`limiteDaExecucao`) é da execução, e não da volta, e o lote que
   * voltou a `pendente` e roda de novo gastou antes (RF3). Sem ele vale só o gasto da volta: é o `local` das ferramentas de medição, sem execução gravada. Em `apps/*\/src` quem monta o gateway o entrega, e o teste da fiação o prova.
   */
  readonly gasto?: GastoDaExecucao
  /**
   * A subida conferiu a D62 desta instância (`SoberaniaNaSubida`)? Lida a cada chamada. Com adaptador que manda o conteúdo para fora, a tarefa
   * que leva texto de aluno só sai se `conferida`; **sem ela, vale não conferida** (falha fechada). O adaptador falso e o local não mandam nada
   * para fora e não precisam dela.
   */
  readonly soberania?: DeclaracaoDeSoberania
  readonly logger?: LLMLogger
  readonly relogio?: Clock
  /** Onde as métricas do gateway são contadas (`ia.pedido_acima_do_teto`, as da chamada, a da degradação e a do uso do teto). Sem ele tudo vale do mesmo jeito, só sem a métrica. */
  readonly medidor?: Meter
  /**
   * O limite de tokens por minuto (49.0): reserva antes de cada chamada ao modelo. Sem ele (o `local` sem `LLM_TOKENS_POR_MINUTO`, a ferramenta de medição) a chamada não espera
   * nem desce de degrau.
   */
  readonly limiteDeTokens?: LimiteDeTokens
  /**
   * O limitador **da reserva** (F5b, 2.0): o `TokenLimiter` dela, com o contratado dela (`LLM_RESERVA_TOKENS_POR_MINUTO`) e os mesmos baldes por fila. Toda chamada à reserva reserva nele, no balde `provedor:modelo` dela,
   * depois da queda do principal e depois do sem vaga dele (7.0); sem vaga ali, `IA_INDISPONIVEL`/`sem_vaga`. Sem ele (reserva sem contratado, só no `local`, ou sem reserva) a reserva não tem balde e a chamada vai direto.
   */
  readonly limiteDeTokensDaReserva?: LimiteDeTokens
  /** A conferência da D62 **da reserva** (F5b, 2.0): a porta de `reservaElegivel`. Ausente vale não conferida, e a reserva não é elegível. Quem a lê é o roteamento (4.0). */
  readonly soberaniaDaReserva?: DeclaracaoDeSoberania
  /**
   * O provedor de reserva (F5b, 4.0): o adaptador dele (com a resiliência própria, o disjuntor no `provedor` dele), o ambiente em que a configuração subiu e `MODELOS_APROVADOS`, ou o que o teste injeta. Na queda do principal a
   * chamada vai a ele **uma vez**, se `reservaElegivel` (com `soberaniaDaReserva`) diz que a tarefa pode. Sem ele não há reserva, e a queda termina como na X6.
   */
  readonly reserva?: { readonly adaptador: ModelAdapter; readonly ambiente: Environment; readonly aprovados?: readonly ModeloAprovado[] }
  /** O modelo menor de cada perfil que tem o seu (`LLM_MODELO_MENOR_<PERFIL>`): o degrau depois da espera. O turno do Tutor nunca o usa. */
  readonly modelosMenores?: Readonly<Partial<Record<Perfil, string>>>
  /** O preço de cada modelo (`provedor:modelo`, com as vigências). Sem ele vale `PRECO_DOS_MODELOS`; o teste injeta a tabela com os preços que prova. */
  readonly precos?: TabelaDePrecos
}

/** Quanto o pedido espera pela vaga de tokens antes de descer um degrau: o "Pensando" que o aluno aguenta (`aluno/Tutor.tsx`), dentro do prazo único da execução (RF7). */
export const ESPERA_MAXIMA_DA_VAGA_MS = 8_000
/** O piso de cada espera entre duas tentativas de reservar: o balde que libera em 1 ms não vira laço apertado contra o Redis. */
const ESPERA_MINIMA_ENTRE_RESERVAS_MS = 50
/** Quanto a última reserva vale como "uso do teto": depois de um minuto sem reservar, o balde esvaziou e a métrica volta a 0. */
const VALIDADE_DO_USO_DO_TETO_MS = 60_000
/** Os degraus da degradação, nesta ordem (`ia.degradacao{degrau}`). */
const DEGRAUS = ['espera', 'modelo_menor', 'indisponivel', 'provedor_de_reserva'] as const
type Degrau = (typeof DEGRAUS)[number]
/** Os degraus do balde e do 429: o da reserva (a queda) tem o seu método, com o log dele. */
type DegrauDaVaga = Exclude<Degrau, 'provedor_de_reserva'>
/** No máximo duas chamadas por destino (a primeira e a repetição por saída inválida): com a reserva, quatro por execução. */
const CHAMADAS_MAXIMAS_POR_DESTINO = 2

export const MOTIVO_MODELO_MENOR_SEM_PRECO =
  'LLM_MODELO_MENOR_<PERFIL> precisa de preço em PRECO_DOS_MODELOS (packages/core/src/ia/consumo.ts): sem preço o degrau do gateway gastaria sem a conta da D14, e o modelo real só entra com a D37'
export const MOTIVO_MODELO_DA_RESERVA_SEM_PRECO =
  'LLM_RESERVA_MODELO e LLM_RESERVA_MODELO_<PERFIL> precisam de preço em PRECO_DOS_MODELOS (packages/core/src/ia/consumo.ts, chave identidade:modelo) fora de AMBIENTE=local: sem preço a chamada da reserva gravaria custo zero e o orçamento de IA subestimaria o gasto (D14)'
export const MOTIVO_MODELO_SEM_PRECO =
  'LLM_MODELO e LLM_MODELO_<PERFIL> precisam de preço em PRECO_DOS_MODELOS (packages/core/src/ia/consumo.ts, chave provedor:modelo) fora de AMBIENTE=local: sem preço a chamada gravaria custo zero e o orçamento de IA subestimaria o gasto (D14)'

/** A espera entre duas reservas, cortada pelo sinal de quem chamou (o prazo único da execução, ou o desligamento): o prazo que vence na espera a encerra na hora. */
function wait(ms: number, sinal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolver, rejeitar) => {
    if (sinal?.aborted === true) {
      rejeitar(new LLMError('IA_TEMPO_ESGOTADO'))
      return
    }
    const cancelar = (): void => {
      clearTimeout(temporizador)
      rejeitar(new LLMError('IA_TEMPO_ESGOTADO'))
    }
    const temporizador = setTimeout(() => {
      sinal?.removeEventListener('abort', cancelar)
      resolver()
    }, ms)
    sinal?.addEventListener('abort', cancelar, { once: true })
  })
}

/** A chamada ao adaptador: a correção só existe na repetição, e o modelo só quando o degrau trocou o do perfil. */
function chamadaAoModelo<Entrada, Saida>(base: Pick<ModelCall<Entrada, Saida>, 'tarefa' | 'entrada' | 'sinal'>, correcao: RepairHint | undefined, modelo: string | undefined): ModelCall<Entrada, Saida> {
  return { ...base, ...(correcao === undefined ? {} : { correcao }), ...(modelo === undefined ? {} : { modelo }) }
}

/** As medidas do gateway, criadas na subida (o medidor pode faltar: sem ele tudo vale do mesmo jeito, só sem a métrica). Cada série nasce em zero: o `increase()` do alerta não conta o primeiro ponto de uma série nova. */
interface Medidas {
  readonly pedidosAcimaDoTeto?: Counter
  readonly degradacao?: Counter
  readonly duracaoDaChamada?: Histogram
  readonly errosDaChamada?: Counter
  readonly duracaoDaLeituraDoGasto?: Histogram
  readonly falhasDaLeituraDoGasto?: Counter
}

/**
 * A hora do processo, a que o `setTimeout` obedece: a espera pela vaga e a validade do uso do teto medem **tempo decorrido**, e por isso leem o mesmo relógio dos temporizadores
 * (e o `vi.useFakeTimers` dos testes, que falsifica os dois juntos). O `relogio` injetado (`Clock`) é o do **dia de negócio** (o freio diário, o mês do orçamento, o `em` do consumo): um
 * teste o fixa numa data, e a espera, que depende de o relógio andar, ficaria parada nele.
 */
const horaDoProcessoMs = (): number => Date.now()

/** O uso do teto de um balde `provedor:modelo` na última reserva dele: a série da métrica leva os dois rótulos, porque o principal e a reserva podem ter o mesmo modelo (os dois falsos) ou o mesmo provedor. */
interface UsoDoTeto {
  readonly valor: number
  readonly em: number
  readonly provedor: string
  readonly modelo: string
}

function createMedidas(medidor: Meter | undefined, usosDoTeto: ReadonlyMap<string, UsoDoTeto>): Medidas {
  if (medidor === undefined) return {}
  const pedidosAcimaDoTeto = medidor.createCounter(METRICS.pedidoAcimaDoTeto, { description: 'Pedidos de IA recusados acima do teto de entrada da tarefa, por tarefa' })
  const degradacao = medidor.createCounter(METRICS.degradacaoDeIa, { description: 'Pedidos de IA que desceram um degrau da degradação (espera, modelo menor, indisponível, provedor de reserva), por degrau' })
  const duracaoDaChamada = medidor.createHistogram(METRICS.duracaoDaChamadaDeIa, {
    unit: 's',
    description: 'Duração de cada chamada ao provedor de IA, por provedor, perfil e resultado',
    advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_DA_CHAMADA_S },
  })
  const errosDaChamada = medidor.createCounter(METRICS.errosDaChamadaDeIa, { description: 'Chamadas ao provedor de IA que terminaram em erro, por provedor, perfil e código' })
  const duracaoDaLeituraDoGasto = medidor.createHistogram(METRICS.duracaoDaLeituraDoGasto, {
    unit: 's',
    description: 'Duração da leitura do gasto anterior da execução, antes da primeira chamada ao modelo',
    advice: { explicitBucketBoundaries: LIMITES_DO_HISTOGRAMA_HTTP_S },
  })
  const falhasDaLeituraDoGasto = medidor.createCounter(METRICS.falhasDaLeituraDoGasto, { description: 'Leituras do gasto anterior da execução que falharam, por tarefa' })
  medidor.createObservableGauge(METRICS.usoDoTetoDeTokens, { description: 'Quanto do contratado o balde geral de tokens do provedor e modelo já consumiu no minuto (0,8 é o balde cheio)' }).addCallback((observador) => {
    const agora = horaDoProcessoMs()
    for (const uso of usosDoTeto.values()) observador.observe(agora - uso.em < VALIDADE_DO_USO_DO_TETO_MS ? uso.valor : 0, { provedor: uso.provedor, modelo: uso.modelo })
  })
  for (const degrau of DEGRAUS) degradacao.add(0, { degrau })
  for (const tarefa of TAREFAS_DE_IA) pedidosAcimaDoTeto.add(0, { tarefa })
  for (const tarefa of TAREFAS_DE_IA) falhasDaLeituraDoGasto.add(0, { tarefa })
  return { pedidosAcimaDoTeto, degradacao, duracaoDaChamada, errosDaChamada, duracaoDaLeituraDoGasto, falhasDaLeituraDoGasto }
}

/** Com qual modelo a chamada sai e o que reservar dele. `modelo` ausente é o do perfil. */
interface Vaga {
  readonly modelo?: string
  readonly reserva?: ReservaDeTokens
}

/** O balde do destino recusou o pedido (depois da espera e do menor, no principal): quem chamou decide se a reserva atende ou se termina `sem_vaga`. */
interface SemVaga {
  readonly semVaga: true
  readonly msAteLiberar: number
}

function faltouVaga(vaga: Vaga | SemVaga): vaga is SemVaga {
  return 'semVaga' in vaga
}

/** Funções cujo gasto é de um aluno: sem `alunoId` não há como consultar o freio dele, e a chamada é recusada. */
const FUNCOES_COM_ORCAMENTO_POR_ALUNO: ReadonlySet<ChaveDeFuncao> = new Set<ChaveDeFuncao>(['tutor_com_o_aluno'])

/** Os limites do histograma da chamada ao modelo, em segundos: da resposta rápida do Tutor ao prazo de 140 s da ferramenta. */
const LIMITES_DO_HISTOGRAMA_DA_CHAMADA_S = [0.5, 1, 2, 5, 10, 20, 30, 60, 90, 140]

const PROBLEMAS_MAXIMOS_NA_REPETICAO = 8
export const MODELO_DA_REGRA_FIXA = 'regra_fixa'

type Interpretacao<Saida> =
  | { readonly ok: true; readonly saida: Saida }
  // `naConferencia`: o JSON e o schema passaram, e quem reprovou foi a conferência da tarefa (o conteúdo, não a forma).
  | { readonly ok: false; readonly problemas: readonly string[]; readonly naConferencia?: boolean }

/** Do texto do modelo à saída que o domínio pode usar: JSON, schema, ajuste e conferência da tarefa, nesta ordem. */
function interpretar<Entrada, Saida>(tarefa: TaskDefinition<Entrada, Saida>, entrada: Entrada, texto: string): Interpretacao<Saida> {
  let bruto: unknown
  try {
    bruto = JSON.parse(texto)
  } catch {
    return recusadaNaForma(tarefa, entrada, texto, ['A resposta não é um JSON válido: veio texto fora do objeto, ou o objeto veio cortado.'])
  }
  // A tela mostra o texto como texto: a marcação que o modelo põe por hábito sai antes de validar.
  const limpo = semMarcacao(bruto)
  const validada = validate(tarefa, entrada, tarefa.prepararResposta?.(entrada, limpo) ?? limpo)
  // O que o schema recusa não chega à `conferir`: quem confere o texto cru é `recusadaNaForma`.
  return validada.ok || validada.naConferencia === true ? validada : recusadaNaForma(tarefa, entrada, texto, validada.problemas)
}

/** A resposta com a forma errada: os problemas da forma e, da tarefa que confere o texto cru, os do que ele diz. */
function recusadaNaForma<Entrada, Saida>(tarefa: TaskDefinition<Entrada, Saida>, entrada: Entrada, texto: string, daForma: readonly string[]): Interpretacao<Saida> {
  return { ok: false, problemas: [...daForma, ...(tarefa.problemasDoTextoRecusado?.(entrada, texto) ?? [])] }
}

function validate<Entrada, Saida>(tarefa: TaskDefinition<Entrada, Saida>, entrada: Entrada, bruto: unknown): Interpretacao<Saida> {
  const lida = tarefa.esquemaDeSaida.safeParse(bruto)
  if (!lida.success) {
    const problemas = lida.error.issues.slice(0, PROBLEMAS_MAXIMOS_NA_REPETICAO).map((problema) => `${problema.path.join('.') || 'resposta'}: ${problema.message}`)
    return { ok: false, problemas }
  }
  const saida = tarefa.ajustar?.(entrada, lida.data) ?? lida.data
  const problemas = tarefa.conferir?.(entrada, saida) ?? []
  return problemas.length === 0 ? { ok: true, saida } : { ok: false, problemas: problemas.slice(0, PROBLEMAS_MAXIMOS_NA_REPETICAO), naConferencia: true }
}

/**
 * Uma chamada que saiu para o modelo, e é uma linha de `consumo_ia` (D14): o custo pelo preço vigente no instante dela. O `codigoDeErro` é pessimista desde o começo (a chamada que saiu e não
 * terminou de ser lida conta como falha de indisponibilidade) e se acerta quando a saída é lida e reprovada. A última chamada de uma execução que deu certo vira `concluida` ao gravar.
 */
interface ChamadaEnviada {
  /** Quem a recebeu: a linha de consumo, o preço e o rótulo da chamada leem este destino, e não o do adaptador do principal. */
  readonly destino: DestinoDaChamada
  readonly modelo: string
  readonly tokensDeEntrada: number
  readonly tokensDeSaida: number
  readonly custoMicros: number
  readonly duracaoMs: number
  readonly em: Date
  codigoDeErro: LLMErrorCode
}

/** Para onde uma chamada foi: o que a linha de consumo, a medição e a chave do preço precisam saber de quem a recebeu (F5b, 4.0). */
interface DestinoDaChamada {
  readonly origem: ModelAdapter['origem']
  readonly envio: EnvioDaChamada
  readonly identidade: string
  readonly peloProvedorDeReserva: boolean
}

/** O que a chamada ao modelo devolve: a resposta, a reserva de tokens que o chamador acerta pelo uso real e quando ela começou. */
interface ChamadaAtendida {
  readonly resposta: ModelResponse
  readonly reserva: ReservaDeTokens | undefined
  readonly inicioDaChamada: number
}

/**
 * A falha do provedor que passa a chamada à reserva (F5b, Tech Spec §5, "A chamada" (2)): o disjuntor aberto, o 5xx e a conexão (`IA_INDISPONIVEL` sem motivo) e o prazo. Não é queda: `rejeitada` (pedido ou configuração com defeito),
 * `limite` (falta de vaga: desce ao menor e depois à reserva, `isLimite`), `soberania` e `sem_vaga`, nem o erro que não é da camada de IA.
 */
function isQueda(erro: unknown): boolean {
  if (!(erro instanceof LLMError)) return false
  if (erro.codigoDeIa === 'IA_TEMPO_ESGOTADO') return true
  return erro.codigoDeIa === 'IA_INDISPONIVEL' && (erro.motivo === undefined || erro.motivo === 'disjuntor')
}

/** O 429 que sobrou da repetição (`limite`): o provedor recusou por falta de vaga, e a chamada desce ao menor e, sem vaga ou sem menor, à reserva (Tech Spec §5, "A chamada" (1)). */
function isLimite(erro: unknown): boolean {
  return erro instanceof LLMError && erro.codigoDeIa === 'IA_INDISPONIVEL' && erro.motivo === 'limite'
}

/** De quem é o contador de chamadas deste alvo: o limite é por destino (o principal e a reserva têm duas cada). */
function donoDoAlvo(alvo: Alvo): 'principal' | 'reserva' {
  return alvo.peloProvedorDeReserva ? 'reserva' : 'principal'
}

/** O adaptador que vai receber a chamada e a marca de que é o da reserva. */
interface Alvo {
  readonly adaptador: ModelAdapter
  readonly peloProvedorDeReserva: boolean
}

function destinoDe(alvo: Alvo): DestinoDaChamada {
  const { adaptador } = alvo
  return { origem: adaptador.origem, envio: adaptador.envio, identidade: adaptador.identidade, peloProvedorDeReserva: alvo.peloProvedorDeReserva }
}

interface Gasto {
  /** O que a execução já gastou antes desta volta (`GastoDaExecucao`): o limite da tarefa é da execução inteira. */
  readonly anterior: GastoAnterior
  /** O destino da última chamada: a `medicao` devolvida é a de quem respondeu. */
  destino: DestinoDaChamada
  modelo: string
  tokensDeEntrada: number
  tokensDeSaida: number
  tentativas: number
  /** Só as chamadas que saíram, na ordem: a que não saiu (balde cheio, disjuntor aberto) não é chamada. */
  readonly chamadas: ChamadaEnviada[]
}

/**
 * A implementação da porta, igual para todo adaptador. Em toda chamada, nesta ordem: valida a entrada, confere se a
 * escola (a coordenação ou a Turmma) suspendeu a função, recusa a tarefa de texto de aluno que a subida não conferiu na D62, recusa o pedido acima do teto de entrada da tarefa, consulta o orçamento (salvo na resposta de regra fixa), chama o modelo (o prazo e a repetição do que não cobrou são do `ResilientAdapter`), valida a saída (repetindo uma vez),
 * registra o consumo e escreve o log.
 *
 * Nada que não foi registrado é devolvido: se o registro falhar, a chamada falha (regra 30, item 4).
 */
export class LLMGateway implements LLMProvider {
  private readonly relogio: Clock
  private readonly pedidosAcimaDoTeto: Counter | undefined
  private readonly degradacao: Counter | undefined
  private readonly duracaoDaChamada: Histogram | undefined
  private readonly errosDaChamada: Counter | undefined
  private readonly duracaoDaLeituraDoGasto: Histogram | undefined
  private readonly falhasDaLeituraDoGasto: Counter | undefined
  /** O uso do teto de cada balde `provedor:modelo` na última reserva, lido pela métrica: depois de um minuto sem reservar, vale 0. */
  private readonly usosDoTeto = new Map<string, UsoDoTeto>()

  constructor(private readonly dependencias: LLMGatewayDependencies) {
    this.relogio = dependencias.relogio ?? systemClock
    const medidas = createMedidas(dependencias.medidor, this.usosDoTeto)
    this.pedidosAcimaDoTeto = medidas.pedidosAcimaDoTeto
    this.degradacao = medidas.degradacao
    this.duracaoDaChamada = medidas.duracaoDaChamada
    this.errosDaChamada = medidas.errosDaChamada
    this.duracaoDaLeituraDoGasto = medidas.duracaoDaLeituraDoGasto
    this.falhasDaLeituraDoGasto = medidas.falhasDaLeituraDoGasto
  }

  async generate<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>): Promise<GenerationResult<Saida>> {
    const { tarefa } = pedido
    const { adaptador } = this.dependencias
    const inicio = performance.now()
    // O conteúdo de tarefa que leva texto livre de pessoa (aluno ou professor) não entra no registro de consumo: o
    // registro dele é a conversa, que tem dono, acesso restrito e retenção.
    const conteudo = <Conteudo extends object>(campos: Conteudo): Conteudo | Record<string, never> => (tarefa.levaTextoLivreDePessoa ? {} : campos)

    // A escola do pedido é a de quem está pedindo. Com contexto de escola (a requisição, ou a execução em segundo
    // plano), pedir em nome de outra escola é defeito de quem chamou: recusa antes de consultar, gastar ou registrar
    // na escola errada (regra 10, item 3). Sem escola no contexto não há com o que comparar aqui, e quem recusa é a porta
    // da suspensão, logo abaixo, que lê a escola do contexto e falha fechada (`IA_INDISPONIVEL`): nada executa, nem
    // consulta orçamento, nem registra consumo.
    const escolaDoContexto = currentContext()?.escolaId
    if (escolaDoContexto !== undefined && escolaDoContexto !== pedido.escolaId) {
      const tipo = tarefa.nome
      this.dependencias.logger?.warn({ evento: 'ia.geracao.escola_fora_do_contexto', tipo })
      throw new LLMError('IA_ENTRADA_INVALIDA')
    }

    // Entrada fora do schema é erro de quem chamou, antes de qualquer gasto: chave a mais (um nome) para aqui.
    const lida = tarefa.esquemaDeEntrada.safeParse(pedido.entrada)
    if (!lida.success || (FUNCOES_COM_ORCAMENTO_POR_ALUNO.has(tarefa.funcao) && pedido.alunoId === undefined)) {
      this.avisar(pedido, 'IA_ENTRADA_INVALIDA', inicio, 0)
      throw new LLMError('IA_ENTRADA_INVALIDA')
    }
    const entrada = lida.data
    // O que o registro guarda da entrada: a própria, ou a forma reduzida que a tarefa declara (a classificação do material guarda só os ids das seções, nunca o texto da apostila).
    const entradaDoRegistro: unknown = tarefa.entradaParaORegistro?.(entrada) ?? entrada

    // Função suspensa na escola (pela coordenação ou pela Turmma) não executa nada: nem modelo, nem regra fixa, nem consulta de orçamento (D60).
    try {
      await exigirFuncaoAtiva(this.dependencias.suspensao, tarefa.funcao)
    } catch (erro) {
      this.avisar(pedido, erro instanceof LLMError ? erro.codigoDeIa : 'IA_INDISPONIVEL', inicio, 0)
      throw erro
    }
    // A resposta de regra fixa não gasta modelo e não passa pelo orçamento: o aluno que escreve sobre um assunto
    // delicado recebe a mensagem com o 188 mesmo no fim do freio do dia (D36).
    const fixa = tarefa.semModelo?.(entrada)
    let anterior = SEM_GASTO_ANTERIOR
    if (fixa === undefined) {
      // A D62, antes do teto, do orçamento e do envio: texto de aluno não sai para provedor que a subida não conferiu.
      this.exigirSoberania(pedido, inicio)
      // Antes do orçamento e do envio: o pedido que estoura o teto da tarefa é defeito nosso, e não gasta nada nem a vez de ninguém.
      this.exigirPedidoDentroDoTeto(pedido, entrada, inicio)
      await this.exigirOrcamento(pedido, inicio)
      // O que a execução já gastou, antes da primeira chamada: a regra fixa não chama modelo e não é passo, e por isso nem lê.
      anterior = await this.readGastoAnterior(pedido, inicio)
    }

    const gasto: Gasto = { anterior, destino: destinoDe({ adaptador, peloProvedorDeReserva: false }), modelo: adaptador.modeloDoPerfil(tarefa.perfil), tokensDeEntrada: 0, tokensDeSaida: 0, tentativas: 0, chamadas: [] }
    let saida: Saida
    try {
      saida = fixa === undefined ? await this.chamarAteValer(pedido, entrada, gasto) : this.exigirSaidaFixa(tarefa, entrada, fixa)
    } catch (erro) {
      const codigo: LLMErrorCode = erro instanceof LLMError ? erro.codigoDeIa : 'IA_INDISPONIVEL'
      // Erro que não é da camada é defeito nosso (na versão determinística, na conferência): fica o resumo, sem mensagem.
      if (!(erro instanceof LLMError)) this.dependencias.logger?.warn({ evento: 'ia.geracao.erro_inesperado', erro: summarizeError(erro) })
      const medicao = this.medir(pedido, gasto, inicio, false)
      // O registro da falha é o melhor possível: se ele também falhar, o erro que sobe continua sendo o da chamada.
      // O lote adia o que não saiu (balde cheio, disjuntor aberto) e tenta de novo: a tentativa que nem chegou ao provedor não deixa linha de consumo (D14: a conta é do que foi enviado). As chamadas que saíram antes dela têm a sua.
      const adiavelSemEnvio = pedido.fila === 'lote' && erro instanceof LLMError && erro.semEnvio
      if (gasto.chamadas.length > 0 || !adiavelSemEnvio) {
        await this.registrarLinhas(this.linhasDeConsumo(pedido, gasto, medicao, { estado: 'falhou', codigoDeErro: codigo, conteudo: conteudo({ entrada: entradaDoRegistro }) })).catch(() => undefined)
      }
      this.avisar(pedido, codigo, inicio, gasto.tentativas)
      throw erro instanceof LLMError ? erro : new LLMError('IA_INDISPONIVEL')
    }

    const medicao = this.medir(pedido, gasto, inicio, fixa !== undefined)
    try {
      await this.registrarLinhas(this.linhasDeConsumo(pedido, gasto, medicao, { estado: 'concluida', conteudo: conteudo({ entrada: entradaDoRegistro, saida }) }))
    } catch {
      this.avisar(pedido, 'IA_INDISPONIVEL', inicio, gasto.tentativas)
      throw new LLMError('IA_INDISPONIVEL')
    }
    const tipo = tarefa.nome
    const { duracaoMs, tentativas } = medicao
    this.dependencias.logger?.info({ evento: 'ia.geracao.concluida', tipo, escolaId: pedido.escolaId, execucaoId: pedido.execucaoId, duracaoMs, tentativas })
    return { saida, medicao }
  }

  /**
   * A D62 na chamada: a tarefa com `levaTextoDeAluno` não segue para adaptador que manda o conteúdo para fora sem a subida ter conferido o
   * suboperador do provedor (`pais = 'BR'`, treinamento vedado, as categorias das tarefas). Recusa com `IA_INDISPONIVEL` e o log
   * `ia.geracao.soberania_recusada`, sem registro de consumo (nada saiu). Fica **fora** da resposta de regra fixa, que não envia nada: o aluno no
   * assunto delicado recebe a mensagem com o 188 mesmo com o provedor não conferido (D36). O log leva a tarefa, os ids e o provedor, nunca a
   * entrada nem o pedido (regra 20, item 9).
   */
  private exigirSoberania<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, inicio: number): void {
    const { tarefa } = pedido
    const { envio } = this.dependencias.adaptador
    if (!tarefa.levaTextoDeAluno || !envio.envioExterno || this.dependencias.soberania?.conferida === true) return
    const tipo = tarefa.nome
    const duracaoMs = Math.round(performance.now() - inicio)
    this.dependencias.logger?.warn({ evento: 'ia.geracao.soberania_recusada', tipo, codigo: 'IA_INDISPONIVEL', escolaId: pedido.escolaId, execucaoId: pedido.execucaoId, provedorId: envio.provedorId, duracaoMs })
    throw new LLMError('IA_INDISPONIVEL', undefined, 'soberania')
  }

  /**
   * O pedido que a tarefa monta passa do `maximoDeTokensDeEntrada` dela, mesmo com a entrada válida no esquema: o teto não acompanhou um
   * campo ou um prompt que cresceu. Recusa sem registro de consumo (nada foi ao modelo), com a métrica, o log de ids e o código que a tela
   * mostra como "Tentar de novo". O log leva a tarefa e os ids, nunca a entrada nem o pedido (regra 20, item 9).
   */
  private exigirPedidoDentroDoTeto<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, inicio: number): void {
    const { tarefa } = pedido
    if (tokensDoPedido(tarefa, entrada) <= tarefa.maximoDeTokensDeEntrada) return
    this.pedidosAcimaDoTeto?.add(1, { tarefa: tarefa.nome })
    const tipo = tarefa.nome
    const duracaoMs = Math.round(performance.now() - inicio)
    this.dependencias.logger?.warn({ evento: 'ia.geracao.pedido_acima_do_teto', tipo, codigo: 'PEDIDO_ACIMA_DO_TETO', escolaId: pedido.escolaId, execucaoId: pedido.execucaoId, duracaoMs })
    throw new LLMError('PEDIDO_ACIMA_DO_TETO')
  }

  /** Sem conseguir consultar o orçamento, não se gasta: a falha da consulta fecha a porta, não abre. */
  private async exigirOrcamento<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, inicio: number): Promise<void> {
    let codigo: LLMErrorCode | undefined
    let tenteDeNovoEmSegundos: number | undefined
    try {
      const decisao = await this.dependencias.orcamento.check({
        funcao: pedido.tarefa.funcao,
        ...(pedido.alunoId === undefined ? {} : { alunoId: pedido.alunoId }),
        ...(pedido.turmaId === undefined ? {} : { turmaId: pedido.turmaId }),
        ...(pedido.execucaoId === undefined ? {} : { execucaoId: pedido.execucaoId }),
        ...(pedido.fila === undefined ? {} : { fila: pedido.fila }),
      })
      if (!decisao.permitido) {
        codigo = decisao.codigo
        tenteDeNovoEmSegundos = decisao.tenteDeNovoEmSegundos
      }
    } catch {
      codigo = 'IA_INDISPONIVEL'
    }
    if (codigo === undefined) return
    this.avisar(pedido, codigo, inicio, 0)
    throw new LLMError(codigo, tenteDeNovoEmSegundos)
  }

  /**
   * O gasto que a execução já tem no consumo (`GastoDaExecucao`), lido uma vez por pedido, antes da primeira chamada: é o que faz o limite valer para a execução inteira, e não para a volta (RF3: a reentrega do lote
   * que voltou a `pendente` lê o que a passada anterior gastou). Sem execução no pedido, ou sem a porta (o `local` das ferramentas de medição), vale zero. Não conseguir ler fecha a porta, como o orçamento: `IA_INDISPONIVEL`,
   * sem chamada e sem linha de consumo, com o log `ia.gasto.leitura_falhou`, que leva a tarefa, os ids e o código, nunca o pedido nem a mensagem do banco (regra 20, item 9).
   */
  private async readGastoAnterior<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, inicio: number): Promise<GastoAnterior> {
    const { gasto } = this.dependencias
    if (gasto === undefined || pedido.execucaoId === undefined) return SEM_GASTO_ANTERIOR
    const inicioDaLeitura = performance.now()
    try {
      return await gasto.daExecucao(pedido.execucaoId)
    } catch {
      const tipo = pedido.tarefa.nome
      this.falhasDaLeituraDoGasto?.add(1, { tarefa: tipo })
      this.dependencias.logger?.warn({ evento: 'ia.gasto.leitura_falhou', tipo, codigo: 'IA_INDISPONIVEL', escolaId: pedido.escolaId, execucaoId: pedido.execucaoId })
      this.avisar(pedido, 'IA_INDISPONIVEL', inicio, 0)
      throw new LLMError('IA_INDISPONIVEL')
    } finally {
      this.duracaoDaLeituraDoGasto?.record((performance.now() - inicioDaLeitura) / 1_000)
    }
  }

  /** A regra fixa também passa pelo schema e pela conferência: texto nosso com defeito não chega a ninguém. */
  private exigirSaidaFixa<Entrada, Saida>(tarefa: TaskDefinition<Entrada, Saida>, entrada: Entrada, fixa: Saida): Saida {
    const validada = validate(tarefa, entrada, fixa)
    if (!validada.ok) throw new LLMError('IA_SAIDA_INVALIDA')
    return validada.saida
  }

  /**
   * As chamadas da execução, no máximo duas por destino (a primeira e a repetição por saída inválida: quatro com a reserva). A queda do principal (`isQueda`), o 429 que sobrou (`isLimite`, depois do menor) e a falta de vaga no
   * balde dele (depois da espera e do menor) passam à reserva **uma vez**, se `reservaElegivel` a libera para a tarefa e o sinal da execução está vivo: a repetição começa sem a correção do principal e fica na reserva, que nunca volta ao
   * principal, e a reserva reserva no balde `provedor:modelo` dela, sem a espera (o principal já esperou, e a queda não tem tempo a gastar): sem vaga ali, `sem_vaga`. A saída inválida **não** é queda: repete no provedor que respondeu.
   * A reserva que falha termina como hoje (o erro dela sobe: o interativo fica indisponível e o lote adia).
   */
  private async chamarAteValer<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, gasto: Gasto): Promise<Saida> {
    const { tarefa } = pedido
    let alvo: Alvo = { adaptador: this.dependencias.adaptador, peloProvedorDeReserva: false }
    const chamadas = { principal: 0, reserva: 0 }
    let correcao: RepairHint | undefined
    let reprovadaNaConferencia = false
    let problemasDaUltima: readonly string[] = []
    while (chamadas[donoDoAlvo(alvo)] < CHAMADAS_MAXIMAS_POR_DESTINO) {
      // A vaga de tokens vem antes da chamada, e a tentativa só conta depois dela e da conferência do limite (`chamarComDegrau`): a que terminou `IA_INDISPONIVEL` sem sair, ou foi cortada no limite, não deixa o consumo dizer que houve envio.
      const vaga = await this.vagaDoAlvo(pedido, entrada, correcao, alvo)
      if (faltouVaga(vaga)) {
        // Sem vaga no principal, depois da espera e do menor: a reserva elegível, que reserva no balde dela na volta do laço. Sem reserva, ou sem vaga nela, termina `sem_vaga`.
        alvo = this.reservaOuFimSemVaga(pedido, alvo, vaga)
        correcao = undefined
        continue
      }
      chamadas[donoDoAlvo(alvo)] += 1
      // O destino e o modelo que vão receber o pedido: se a chamada falhar, o consumo de `falhou` grava estes (regra 70, item 6), e não os do perfil do principal.
      gasto.destino = destinoDe(alvo)
      gasto.modelo = vaga.modelo ?? alvo.adaptador.modeloDoPerfil(tarefa.perfil)
      let atendida: ChamadaAtendida
      try {
        atendida = await this.chamarComDegrau(pedido, entrada, correcao, vaga, gasto, alvo)
      } catch (erro) {
        const reserva = this.reservaParaOErro(pedido, erro, alvo)
        if (reserva === undefined) throw erro
        this.desviarParaAReserva(pedido, reserva)
        alvo = reserva
        correcao = undefined
        continue
      }
      const { resposta, reserva, inicioDaChamada } = atendida
      const chamada = this.chamadaFeita(gasto.destino, resposta.modelo, { tokensDeEntrada: resposta.tokensDeEntrada, tokensDeSaida: resposta.tokensDeSaida }, inicioDaChamada)
      gasto.chamadas.push(chamada)
      await reserva?.acertar(resposta.tokensDeEntrada + resposta.tokensDeSaida)
      gasto.modelo = resposta.modelo
      gasto.tokensDeEntrada += resposta.tokensDeEntrada
      gasto.tokensDeSaida += resposta.tokensDeSaida
      const interpretada = interpretar(tarefa, entrada, resposta.texto)
      if (interpretada.ok) return interpretada.saida
      chamada.codigoDeErro = 'IA_SAIDA_INVALIDA'
      correcao = { respostaAnterior: resposta.texto, problemas: interpretada.problemas }
      reprovadaNaConferencia = interpretada.naConferencia === true
      problemasDaUltima = interpretada.problemas
    }
    const reserva = this.saidaDeReserva(pedido, entrada, gasto.tentativas, reprovadaNaConferencia ? problemasDaUltima : undefined)
    if (reserva !== undefined) return reserva
    throw new LLMError('IA_SAIDA_INVALIDA')
  }

  /**
   * O principal não atendeu: a reserva, se o erro é queda (`isQueda`) ou o 429 que sobrou (`isLimite`, depois do menor) e a reserva é elegível (`reservaDoPedido`). `rejeitada` (defeito de pedido ou de configuração),
   * `soberania` e `sem_vaga` não levam à reserva: o `sem_vaga` do balde do principal já a tentou, e o da reserva termina.
   */
  private reservaParaOErro<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, erro: unknown, alvo: Alvo): Alvo | undefined {
    return isQueda(erro) || isLimite(erro) ? this.reservaDoPedido(pedido, alvo) : undefined
  }

  /**
   * A reserva que atende o pedido do principal: configurada, ainda não usada (a reserva nunca volta ao principal nem passa a outra), com o sinal da execução vivo e elegível para a tarefa (conferida na D62 e aprovada para a tarefa, o
   * provedor e o modelo dela). A função de elegibilidade é uma só, a da queda e a da falta de vaga.
   */
  private reservaDoPedido<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, alvo: Alvo): Alvo | undefined {
    const { reserva } = this.dependencias
    if (reserva === undefined || alvo.peloProvedorDeReserva || pedido.sinal?.aborted === true) return undefined
    return this.reservaAtende(pedido.tarefa, reserva) ? { adaptador: reserva.adaptador, peloProvedorDeReserva: true } : undefined
  }

  /** A reserva é elegível para a tarefa: a função é a da 1.0, com a conferência da D62 da subida e as aprovações. */
  private reservaAtende(tarefa: { readonly nome: TarefaDeIa; readonly perfil: Perfil }, reserva: NonNullable<LLMGatewayDependencies['reserva']>): boolean {
    const { soberaniaDaReserva } = this.dependencias
    return reservaElegivel(
      { nome: tarefa.nome, perfil: tarefa.perfil },
      { reserva: reserva.adaptador, ambiente: reserva.ambiente, ...(soberaniaDaReserva === undefined ? {} : { soberania: soberaniaDaReserva }), ...(reserva.aprovados === undefined ? {} : { aprovados: reserva.aprovados }) },
    )
  }

  /**
   * A chamada que caiu sem sair (o disjuntor aberto, `semEnvio`) devolve a vaga ao balde na hora: o desvio à reserva não pode deixar a estimativa dela no balde do destino por um minuto, até o balde
   * encher e o `sem_vaga` (que não é queda) tirar do ar o que a reserva atenderia. A que pode ter saído (5xx, conexão, prazo) mantém a estimativa: o provedor pode tê-la contado, e superestimar é o lado seguro (D14).
   * A vaga é a da chamada que caiu: a do menor quando foi ele que caiu, e nunca a do principal, que o 429 já gastou.
   */
  private async devolverAVaga(vaga: Vaga, erro: unknown): Promise<void> {
    if (erro instanceof LLMError && erro.semEnvio) await vaga.reserva?.acertar(0)
  }

  /** A vaga de tokens do destino: o balde do principal (com a espera e o menor) ou o da reserva, `provedor:modelo` dela. `SemVaga` é a recusa do balde: quem chamou decide o que vem depois. */
  private async vagaDoAlvo<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, correcao: RepairHint | undefined, alvo: Alvo): Promise<Vaga | SemVaga> {
    return alvo.peloProvedorDeReserva ? await this.reservarNaReserva(pedido, entrada, correcao, alvo) : await this.reservarVaga(pedido, entrada, correcao)
  }

  /**
   * A vaga da reserva, no balde `provedor:modelo` dela e na fila do pedido, **sem espera**: o principal já esperou os 8 s, e a queda não tem tempo a gastar do prazo da execução. Acertada pelo uso real, e devolvida quando a
   * chamada cai sem sair, como a do principal. Sem o limitador dela (o `local`) a chamada vai direto.
   */
  private async reservarNaReserva<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, correcao: RepairHint | undefined, alvo: Alvo): Promise<Vaga | SemVaga> {
    const limite = this.dependencias.limiteDeTokensDaReserva
    if (limite === undefined) return {}
    const { identidade } = alvo.adaptador
    const modelo = alvo.adaptador.modeloDoPerfil(pedido.tarefa.perfil)
    const resultado = await limite.reservar(this.chaveDoBalde(identidade, modelo), this.estimativaDoPedido(pedido, entrada, correcao), pedido.fila ?? 'normal')
    this.anotarUsoDoTeto(identidade, modelo, resultado.usoDoTeto)
    return resultado.concedida ? { reserva: resultado.reserva } : { semVaga: true, msAteLiberar: resultado.msAteLiberar }
  }

  /** O balde do destino recusou: a reserva elegível, que passa a ser o destino, ou, sem ela (ou se o destino já é a reserva), o fim `sem_vaga`. */
  private reservaOuFimSemVaga<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, alvo: Alvo, vaga: SemVaga): Alvo {
    const reserva = this.reservaDoPedido(pedido, alvo)
    if (reserva === undefined) throw this.semVaga(pedido, alvo, vaga.msAteLiberar)
    this.desviarParaAReserva(pedido, reserva)
    return reserva
  }

  /**
   * O fim sem vaga: o balde do destino recusou e não há mais a quem pedir. `IA_INDISPONIVEL` com o motivo `sem_vaga` (`semEnvio`) e a espera do balde, e o degrau `indisponivel` conta. O `modeloId` do log é o do menor, se a tarefa o
   * tinha, ou o do destino.
   */
  private semVaga<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, alvo: Alvo, msAteLiberar: number): LLMError {
    const doDestino = alvo.adaptador.modeloDoPerfil(pedido.tarefa.perfil)
    this.descer('indisponivel', pedido.tarefa.nome, (alvo.peloProvedorDeReserva ? undefined : this.modeloMenorDaTarefa(pedido)) ?? doDestino)
    // O balde diz quando libera: o lote adia o job por esse tempo (`tenteDeNovoEmSegundos`) em vez de falhar.
    return new LLMError('IA_INDISPONIVEL', Math.max(1, Math.ceil(msAteLiberar / 1_000)), 'sem_vaga')
  }

  /** O degrau da reserva: a métrica e o log só com a tarefa, os ids e o `provedorId` dela. Nunca a entrada, o pedido nem a chave (regra 20, item 9). */
  private desviarParaAReserva<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, reserva: Alvo): void {
    const tipo = pedido.tarefa.nome
    const provedorId = reserva.adaptador.identidade
    this.degradacao?.add(1, { degrau: 'provedor_de_reserva' })
    this.dependencias.logger?.info({ evento: 'ia.geracao.provedor_de_reserva', tipo, escolaId: pedido.escolaId, execucaoId: pedido.execucaoId, provedorId })
  }

  /**
   * A chamada ao modelo da vaga e, se o principal devolver o `limite` (o 429 que sobrou da repetição, falta de vaga do provedor, regra 80, item 4), o mesmo degrau do balde cheio: o modelo menor.
   * A linha da chamada que o principal recusou já está em `gasto.chamadas`. Devolve também a reserva da chamada que respondeu, que o chamador acerta pelo uso real, e quando ela começou.
   */
  private async chamarComDegrau<Entrada, Saida>(
    pedido: GenerationRequest<Entrada, Saida>,
    entrada: Entrada,
    correcao: RepairHint | undefined,
    vaga: Vaga,
    gasto: Gasto,
    alvo: Alvo,
  ): Promise<ChamadaAtendida> {
    const { tarefa } = pedido
    // O prazo da chamada é do `ResilientAdapter`, que sabe o do perfil. O sinal de quem chamou (o executor) o cancela.
    const sinal = pedido.sinal ?? new AbortController().signal
    // O limite da execução, **fora** do `try`: o corte não é falha do provedor, e a queda à reserva e o degrau do menor, que leem o erro do `catch`, não o veem. O passo cortado não conta em `tentativas`.
    await this.conferirPasso(pedido, entrada, correcao, gasto, alvo, vaga)
    gasto.tentativas += 1
    const inicioDaChamada = performance.now()
    try {
      const resposta = await this.chamarContando(pedido, chamadaAoModelo({ tarefa, entrada, sinal }, correcao, vaga.modelo), gasto, inicioDaChamada, correcao, alvo)
      return { resposta, reserva: vaga.reserva, inicioDaChamada }
    } catch (erro) {
      // Só o 429 que sobrou, e só na chamada ao principal: o menor que também recusa não desce de novo, e vai à reserva. O menor é do principal: a reserva não desce a ele.
      const desceAoMenor = !alvo.peloProvedorDeReserva && isLimite(erro) && vaga.modelo === undefined
      const menor = desceAoMenor ? await this.descerPorLimite(pedido, entrada, correcao, this.reservaParaOErro(pedido, erro, alvo) !== undefined) : undefined
      if (menor === undefined) {
        // A vaga do principal que caiu sem sair volta ao balde; a do 429 (que saiu) fica com a estimativa.
        await this.devolverAVaga(vaga, erro)
        throw erro
      }
      gasto.modelo = menor.modelo
      // O menor também é um passo: a chamada que o 429 recusou já está em `gasto.chamadas`, e o menor mais caro que o principal pode não caber. Cortado, só a vaga dele volta: a do principal, cujo 429 saiu, fica.
      await this.conferirPasso(pedido, entrada, correcao, gasto, alvo, menor)
      const inicioDoMenor = performance.now()
      try {
        const resposta = await this.chamarContando(pedido, chamadaAoModelo({ tarefa, entrada, sinal }, correcao, menor.modelo), gasto, inicioDoMenor, correcao, alvo)
        return { resposta, reserva: menor.reserva, inicioDaChamada: inicioDoMenor }
      } catch (erroDoMenor) {
        // A vaga é a do menor, e não a do principal: o menor que caiu sem sair (o disjuntor aberto) devolve a dele.
        await this.devolverAVaga(menor, erroDoMenor)
        throw erroDoMenor
      }
    }
  }

  /** Só quando o modelo respondeu na forma certa e errou no conteúdo (`problemas` presente): modelo que devolve lixo continua sendo falha. */
  private saidaDeReserva<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, tentativas: number, problemas: readonly string[] | undefined): Saida | undefined {
    const { tarefa } = pedido
    const reserva = problemas === undefined ? undefined : tarefa.reservaQuandoInvalida?.(entrada, problemas)
    if (reserva === undefined) return undefined
    const validada = validate(tarefa, entrada, reserva)
    if (!validada.ok) return undefined
    const tipo = tarefa.nome
    this.dependencias.logger?.info({ evento: 'ia.geracao.reserva', tipo, escolaId: pedido.escolaId, execucaoId: pedido.execucaoId, tentativas })
    return validada.saida
  }

  /**
   * O limite da execução, antes de **cada** chamada que sai (`techspec.md` §5, "Limite", 3): a do modelo da vaga (o principal, ou o menor do balde cheio) e a do menor no degrau do 429. Confere os passos
   * (`anterior.passos + chamadas desta volta + 1`) e o custo (`anterior.custo + o das chamadas desta volta + o pior caso do passo`, o pedido com a correção que ele leva mais o teto de saída, **ao preço do modelo que o recebe**,
   * vigente agora; sem preço na tabela, o preço-teto do perfil). As chamadas desta volta são as que saíram (`gasto.chamadas`): a que o disjuntor barrou não é passo, e a repetição de uma volta que já gastou conta.
   *
   * Não cabendo, o passo não sai: a vaga que ele reservou volta ao balde (`acertar(0)`) e o pedido termina `LIMITE_DA_EXECUCAO`, **sem** `motivo` (o corte não é queda, não leva à reserva e não é `semEnvio`: sem chamada, o lote grava
   * a linha, sem tokens nem provedor, e não adia). O corte não vira linha de chamada nem erro do provedor. O degrau `modelo_menor` que o balde cheio ou o 429 já contou **fica contado**: a descida aconteceu, e a métrica mede a
   * pressão sobre o principal, não o que o limite fez depois. **O corte não soma em `tentativas`:** a conferência vem antes de `gasto.tentativas += 1`, e passo que não saiu não é tentativa. O corte não deixa linha própria: se nada
   * saiu antes, o lote grava a linha do pedido sem chamada, com `tentativas` 0, que `daExecucao` não conta como passo na leitura seguinte; se chamadas saíram, ficam só as linhas delas, cada uma com 1. Decisão da rodada 4 da revisão da spec.
   */
  private async conferirPasso<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, correcao: RepairHint | undefined, gasto: Gasto, alvo: Alvo, vaga: Vaga): Promise<void> {
    const { tarefa } = pedido
    const modelo = vaga.modelo ?? alvo.adaptador.modeloDoPerfil(tarefa.perfil)
    const preco = precoDoModelo(chaveDoPreco(alvo.adaptador.identidade, modelo), this.relogio.agora(), this.dependencias.precos) ?? PRECO_TETO_POR_PERFIL[tarefa.perfil]
    const daVolta = { passos: gasto.chamadas.length, custoMicros: gasto.chamadas.reduce((soma, chamada) => soma + chamada.custoMicros, 0) }
    if (passoCabe({ limite: tarefa.limiteDaExecucao, anterior: gasto.anterior, daVolta, custoDoPasso: custoDoPasso(tarefa, tokensDoPedido(tarefa, entrada, correcao), preco) })) return
    await vaga.reserva?.acertar(0)
    throw new LLMError('LIMITE_DA_EXECUCAO')
  }

  /** A chamada ao modelo. Se ela cai, a que saiu deixa a sua linha estimada em `gasto.chamadas` antes de o erro subir. */
  private async chamarContando<Entrada, Saida>(
    pedido: GenerationRequest<Entrada, Saida>,
    aoModelo: ModelCall<Entrada, Saida>,
    gasto: Gasto,
    inicioDaChamada: number,
    correcao: RepairHint | undefined,
    alvo: Alvo,
  ): Promise<ModelResponse> {
    const { entrada } = aoModelo
    try {
      return await this.chamarModelo(pedido, aoModelo, alvo)
    } catch (erro) {
      // A chamada que saiu e não voltou com uso (o prazo, a conexão, o servidor, o 429 que sobrou e o outro 4xx) custa o que se estima: a entrada contada e a saída no teto da tarefa (D14, superestima). A que não saiu (o disjuntor aberto) não é chamada.
      if (!(erro instanceof LLMError && erro.semEnvio)) gasto.chamadas.push(this.chamadaSemUso(pedido, entrada, correcao, destinoDe(alvo), gasto.modelo, inicioDaChamada, erro instanceof LLMError ? erro.codigoDeIa : 'IA_INDISPONIVEL'))
      throw erro
    }
  }

  /** Uma chamada ao adaptador, medida: a duração e, se falhou, o código. Só o que o provedor fez: a espera pela vaga e a repetição por saída inválida ficam de fora. */
  private async chamarModelo<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, chamada: ModelCall<Entrada, Saida>, alvo: Alvo): Promise<ModelResponse> {
    const { adaptador } = alvo
    const atributos = { provedor: adaptador.identidade, perfil: pedido.tarefa.perfil }
    const inicio = performance.now()
    try {
      const resposta = await adaptador.chamar(chamada)
      this.duracaoDaChamada?.record((performance.now() - inicio) / 1_000, { ...atributos, resultado: 'ok' })
      return resposta
    } catch (erro) {
      this.duracaoDaChamada?.record((performance.now() - inicio) / 1_000, { ...atributos, resultado: 'erro' })
      this.errosDaChamada?.add(1, { ...atributos, codigo: erro instanceof LLMError ? erro.codigoDeIa : 'IA_INDISPONIVEL' })
      throw erro
    }
  }

  /**
   * O limite de tokens por minuto (49.0, regra 80, item 4), antes de cada chamada ao modelo, depois da D62, do teto de entrada e do orçamento: o pedido que estes recusam não reserva nada.
   * Reserva a estimativa do pedido (a da repetição inclui a resposta anterior e a correção) mais o máximo de saída, e, sem vaga:
   *
   * 1. **espera** até `ESPERA_MAXIMA_DA_VAGA_MS`, no ritmo do `msBeforeNext` do balde, cortada pelo `pedido.sinal`: o prazo único da execução cobre a espera;
   * 2. **o modelo menor** do perfil, uma reserva só, se houver e se a tarefa puder (o turno do Tutor, nunca);
   * 3. **`SemVaga`**: quem chamou (`chamarAteValer`) vai à reserva elegível, no balde dela, e só sem reserva, ou sem vaga nela, termina `IA_INDISPONIVEL` (`semVaga`), sem troca contada e sem erro cru.
   *
   * O 429 que o provedor devolve **depois** de a vaga ser concedida (o `limite` do `ResilientAdapter`) desce o mesmo degrau 2, em `descerPorLimite`, sem a espera, e depois a reserva.
   * Sem limitador configurado, a chamada vai direto ao modelo do perfil.
   */
  private async reservarVaga<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, correcao: RepairHint | undefined): Promise<Vaga | SemVaga> {
    const limite = this.dependencias.limiteDeTokens
    if (limite === undefined) return {}
    const { tarefa } = pedido
    const fila = pedido.fila ?? 'normal'
    const estimativa = this.estimativaDoPedido(pedido, entrada, correcao)
    const { identidade } = this.dependencias.adaptador
    const principal = this.dependencias.adaptador.modeloDoPerfil(tarefa.perfil)
    const limiteDaEspera = horaDoProcessoMs() + ESPERA_MAXIMA_DA_VAGA_MS
    let esperou = false
    let msAteLiberar: number
    for (;;) {
      const resultado = await limite.reservar(this.chaveDoBalde(identidade, principal), estimativa, fila)
      this.anotarUsoDoTeto(identidade, principal, resultado.usoDoTeto)
      if (resultado.concedida) return { reserva: resultado.reserva }
      msAteLiberar = resultado.msAteLiberar
      const restante = limiteDaEspera - horaDoProcessoMs()
      if (restante <= 0) break
      if (!esperou) {
        esperou = true
        this.descer('espera', tarefa.nome, principal)
      }
      await wait(Math.min(Math.max(resultado.msAteLiberar, ESPERA_MINIMA_ENTRE_RESERVAS_MS), restante), pedido.sinal)
    }
    return (await this.reservarOMenor(pedido, estimativa, fila, limite)) ?? { semVaga: true, msAteLiberar }
  }

  /** O modelo menor que a tarefa pode usar: o do perfil, salvo as que nunca descem (o Tutor e a classificação). */
  private modeloMenorDaTarefa<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>): string | undefined {
    const { tarefa } = pedido
    return TAREFAS_SEM_MODELO_MENOR.has(tarefa.nome) ? undefined : this.dependencias.modelosMenores?.[tarefa.perfil]
  }

  /** O que o pedido reserva no balde: a entrada contada (com a correção da repetição) e o máximo de saída da tarefa. */
  private estimativaDoPedido<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, correcao: RepairHint | undefined): number {
    return tokensDoPedido(pedido.tarefa, entrada, correcao) + pedido.tarefa.maximoDeTokensDeSaida
  }

  /** O degrau do modelo menor: a vaga dele no balde próprio, ou nada (a tarefa não o tem, não pode usá-lo, ou o balde dele também está cheio). */
  private async reservarOMenor<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, estimativa: number, fila: NonNullable<GenerationRequest<Entrada, Saida>['fila']>, limite: LimiteDeTokens): Promise<Required<Vaga> | undefined> {
    const menor = this.modeloMenorDaTarefa(pedido)
    if (menor === undefined) return undefined
    const { identidade } = this.dependencias.adaptador
    const resultado = await limite.reservar(this.chaveDoBalde(identidade, menor), estimativa, fila)
    this.anotarUsoDoTeto(identidade, menor, resultado.usoDoTeto)
    if (!resultado.concedida) return undefined
    this.descer('modelo_menor', pedido.tarefa.nome, menor)
    return { modelo: menor, reserva: resultado.reserva }
  }

  /**
   * O principal respondeu 429 depois da repetição: o pedido chegou e o provedor não tem vaga. Desce ao modelo menor, sem a espera de 8 s (o provedor já recusou, o balde nosso estava aberto).
   * Sem menor (a tarefa não o tem, ou é o Tutor ou a classificação, D36) ou sem vaga nele, o 429 vai à reserva elegível (`haReserva`) e, sem ela, termina como o balde cheio: `IA_INDISPONIVEL`, e o `degrau`
   * `indisponivel` conta. Com a reserva a caminho o degrau é o dela, e não o `indisponivel`. Sem limitador configurado não há degrau (o `local`), e o erro sobe como veio. Quem chama relança o `limite` original quando a resposta é `undefined`.
   */
  private async descerPorLimite<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, entrada: Entrada, correcao: RepairHint | undefined, haReserva: boolean): Promise<Required<Vaga> | undefined> {
    const limite = this.dependencias.limiteDeTokens
    if (limite === undefined) return undefined
    const vaga = await this.reservarOMenor(pedido, this.estimativaDoPedido(pedido, entrada, correcao), pedido.fila ?? 'normal', limite)
    if (vaga === undefined && !haReserva) this.descer('indisponivel', pedido.tarefa.nome, this.dependencias.adaptador.modeloDoPerfil(pedido.tarefa.perfil))
    return vaga
  }

  /** O balde é do `provedor:modelo`: o modelo menor tem o seu, a reserva tem o dela, e dois provedores não dividem balde. */
  private chaveDoBalde(identidade: string, modelo: string): string {
    return `${identidade}:${modelo}`
  }

  private anotarUsoDoTeto(provedor: string, modelo: string, uso: number | undefined): void {
    if (uso !== undefined) this.usosDoTeto.set(this.chaveDoBalde(provedor, modelo), { valor: uso, em: horaDoProcessoMs(), provedor, modelo })
  }

  /** Um degrau da vaga (a espera, o modelo menor, o sem vaga): a métrica dele e o log só com a tarefa, o modelo e, no fim, o código. Nunca o pedido (regra 20, item 9). O desvio à reserva (`desviarParaAReserva`) leva também a escola e a execução, que são ids, porque a Operação o cruza com a linha de consumo e com o job. */
  private descer(degrau: DegrauDaVaga, tipo: TarefaDeIa, modeloId: string): void {
    this.degradacao?.add(1, { degrau })
    if (degrau === 'indisponivel') this.dependencias.logger?.warn({ evento: 'ia.geracao.sem_vaga', tipo, modeloId, codigo: 'IA_INDISPONIVEL' })
    else this.dependencias.logger?.info({ evento: degrau === 'espera' ? 'ia.geracao.espera_de_vaga' : 'ia.geracao.modelo_menor', tipo, modeloId })
  }

  private medir<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, gasto: Gasto, inicio: number, regraFixa: boolean): GenerationMeasurement {
    const { destino } = gasto
    return {
      origem: regraFixa ? 'regra_fixa' : destino.origem,
      perfil: pedido.tarefa.perfil,
      modelo: regraFixa ? MODELO_DA_REGRA_FIXA : gasto.modelo,
      promptVersao: pedido.tarefa.prompt.versao,
      tokensDeEntrada: gasto.tokensDeEntrada,
      tokensDeSaida: gasto.tokensDeSaida,
      duracaoMs: Math.round(performance.now() - inicio),
      tentativas: gasto.tentativas,
      // Só há envio externo se alguma chamada chegou a sair para um provedor de fora, e então o provedor vai junto. A regra
      // fixa não chama ninguém: as tentativas ficam em 0, e é isso que a deixa sem envio.
      ...(gasto.tentativas > 0 ? destino.envio : SEM_ENVIO_EXTERNO),
    }
  }

  /** A chamada que saiu, com o custo pelo preço vigente no instante dela (`em`) e a chave `provedor:modelo`. A saída ainda não lida vale falha: quem a lê acerta o `estado`. */
  private chamadaFeita(destino: DestinoDaChamada, modelo: string, tokens: { readonly tokensDeEntrada: number; readonly tokensDeSaida: number }, inicioDaChamada: number): ChamadaEnviada {
    const { precos } = this.dependencias
    const em = this.relogio.agora()
    const preco = precoDoModelo(chaveDoPreco(destino.identidade, modelo), em, precos)
    return { destino, modelo, ...tokens, custoMicros: custoDaChamada(tokens, preco), duracaoMs: Math.round(performance.now() - inicioDaChamada), em, codigoDeErro: 'IA_INDISPONIVEL' }
  }

  /** A chamada que saiu e não voltou com uso: a entrada contada do pedido (a repetição leva a correção) e a saída no teto da tarefa, ao preço do modelo que a recebeu. */
  private chamadaSemUso<Entrada, Saida>(
    pedido: GenerationRequest<Entrada, Saida>,
    entrada: Entrada,
    correcao: RepairHint | undefined,
    destino: DestinoDaChamada,
    modelo: string,
    inicioDaChamada: number,
    codigo: LLMErrorCode,
  ): ChamadaEnviada {
    const { tarefa } = pedido
    const chamada = this.chamadaFeita(destino, modelo, { tokensDeEntrada: tokensDoPedido(tarefa, entrada, correcao), tokensDeSaida: tarefa.maximoDeTokensDeSaida }, inicioDaChamada)
    chamada.codigoDeErro = codigo
    return chamada
  }

  /**
   * As linhas de consumo da execução, **uma por chamada que saiu**, na ordem (D14). A saída inválida de uma chamada seguida de repetição grava `falhou`/`IA_SAIDA_INVALIDA` sem conteúdo (regra 20: a saída que
   * não valeu não fica para depuração); `entrada` e `saida` ficam só na última. Sem chamada que saiu (a regra fixa, o balde cheio, o disjuntor aberto), uma linha só, sem tokens, sem custo e sem envio.
   */
  private linhasDeConsumo<Entrada, Saida>(
    pedido: GenerationRequest<Entrada, Saida>,
    gasto: Gasto,
    medicao: GenerationMeasurement,
    final: { readonly estado: 'concluida' | 'falhou'; readonly codigoDeErro?: LLMErrorCode; readonly conteudo: Pick<ConsumoDeIa, 'entrada' | 'saida'> },
  ): ConsumoDeIa[] {
    const { chamadas } = gasto
    if (chamadas.length === 0) {
      return [this.consumo(pedido, { ...medicao, tentativas: 0, ...SEM_ENVIO_EXTERNO }, { ...final.conteudo, estado: final.estado, ...(final.codigoDeErro === undefined ? {} : { codigoDeErro: final.codigoDeErro }) }, 0, this.relogio.agora(), false)]
    }
    return chamadas.map((chamada, indice) => {
      const ultima = indice === chamadas.length - 1
      const concluida = ultima && final.estado === 'concluida'
      const medida: GenerationMeasurement = {
        origem: chamada.destino.origem,
        perfil: pedido.tarefa.perfil,
        modelo: chamada.modelo,
        promptVersao: pedido.tarefa.prompt.versao,
        tokensDeEntrada: chamada.tokensDeEntrada,
        tokensDeSaida: chamada.tokensDeSaida,
        duracaoMs: chamada.duracaoMs,
        tentativas: 1,
        ...chamada.destino.envio,
      }
      const resultado: Pick<ConsumoDeIa, 'estado' | 'codigoDeErro'> = concluida ? { estado: 'concluida' } : { estado: 'falhou', codigoDeErro: chamada.codigoDeErro }
      return this.consumo(pedido, medida, { ...(ultima ? final.conteudo : {}), ...resultado }, chamada.custoMicros, chamada.em, chamada.destino.peloProvedorDeReserva)
    })
  }

  /** Grava todas, na ordem, e só falha depois de tentar a última: uma que falhou não esconde a seguinte. */
  private async registrarLinhas(linhas: readonly ConsumoDeIa[]): Promise<void> {
    let falhou = false
    for (const linha of linhas) {
      try {
        await this.dependencias.registro.registrar(linha)
      } catch {
        falhou = true
      }
    }
    if (falhou) throw new LLMError('IA_INDISPONIVEL')
  }

  private consumo<Entrada, Saida>(
    pedido: GenerationRequest<Entrada, Saida>,
    medicao: GenerationMeasurement,
    resultado: Pick<ConsumoDeIa, 'entrada' | 'saida' | 'estado' | 'codigoDeErro'>,
    custoMicros: number,
    em: Date,
    peloProvedorDeReserva: boolean,
  ): ConsumoDeIa {
    return {
      // O aluno só entra no consumo das funções que são dele (o Tutor): nas outras, o consumo não tem pessoa (D64).
      ...(pedido.alunoId === undefined || !FUNCOES_COM_ORCAMENTO_POR_ALUNO.has(pedido.tarefa.funcao) ? {} : { alunoId: pedido.alunoId }),
      ...(pedido.execucaoId === undefined ? {} : { execucaoId: pedido.execucaoId }),
      tarefa: pedido.tarefa.nome,
      funcao: pedido.tarefa.funcao,
      ...medicao,
      custoMicros,
      ...resultado,
      peloProvedorDeReserva,
      em,
    }
  }

  /** A tarefa fixa a função e o perfil: o `tipo` no log diz os dois. */
  private avisar<Entrada, Saida>(pedido: GenerationRequest<Entrada, Saida>, codigo: LLMErrorCode, inicio: number, tentativas: number): void {
    const tipo = pedido.tarefa.nome
    const duracaoMs = Math.round(performance.now() - inicio)
    this.dependencias.logger?.warn({ evento: 'ia.geracao.falhou', tipo, codigo, escolaId: pedido.escolaId, execucaoId: pedido.execucaoId, duracaoMs, tentativas })
  }
}

export interface LLMGatewayPorts {
  readonly precos?: TabelaDePrecos
  readonly limiteDeTokens?: LimiteDeTokens
  /** O limitador da reserva (`LLMGatewayDependencies.limiteDeTokensDaReserva`). */
  readonly limiteDeTokensDaReserva?: LimiteDeTokens
  /** A conferência da D62 da reserva (`LLMGatewayDependencies.soberaniaDaReserva`). */
  readonly soberaniaDaReserva?: DeclaracaoDeSoberania
  /** O que a reserva pode atender: `MODELOS_APROVADOS`, ou o que o teste injeta (`reservaElegivel`). Sem ele vale a constante. */
  readonly aprovados?: readonly ModeloAprovado[]
  readonly registro: RegistroDeConsumo
  readonly orcamento: OrcamentoDeIa
  readonly suspensao: SuspensaoDeFuncao
  /** O gasto da execução (`LLMGatewayDependencies.gasto`). */
  readonly gasto?: GastoDaExecucao
  readonly soberania?: DeclaracaoDeSoberania
  readonly logger?: LLMLogger
  readonly relogio?: Clock
  readonly medidor?: Meter
}

/**
 * Monta a porta a partir da configuração: é aqui, e só aqui, que `IA_ADAPTADOR` escolhe o adaptador, e que ele ganha o
 * prazo por perfil, a repetição e o disjuntor.
 */
export function createLLMGateway(config: LLMConfig, { aprovados, ...portas }: LLMGatewayPorts): LLMProvider {
  const interno = adaptadorInterno(config)
  exigirPrecoDosModelos(config, interno, portas.precos, (portas.relogio ?? systemClock).agora())
  const politica: ResiliencePolicy = {
    prazosMs: config.prazosMs,
    recuoMs: config.recuoMs,
    aleatorio: Math.random,
    ...(portas.medidor === undefined ? {} : { medidor: portas.medidor }),
  }
  const adaptador = new ResilientAdapter(interno, politica)
  // A reserva leva a resiliência própria: o disjuntor dela conta no `provedor` dela, e a queda do principal não a abre.
  const daReserva = adaptadorDaReserva(config)
  const reserva = daReserva === undefined || config.reserva === undefined ? {} : { reserva: { adaptador: new ResilientAdapter(daReserva, politica), ambiente: config.reserva.ambiente, ...(aprovados === undefined ? {} : { aprovados }) } }
  return new LLMGateway({ adaptador, ...portas, ...reserva, ...(config.modelosMenores === undefined ? {} : { modelosMenores: config.modelosMenores }) })
}

/**
 * O modelo sem preço em `PRECO_DOS_MODELOS` recusa a subida (D14): o menor de um perfil em qualquer ambiente (49.0: o degrau gastaria sem conta), o do principal fora de `AMBIENTE=local` com
 * `openai_compat` (`config.exigePreco`: a chamada gravaria custo zero onde há cobrança) e o da reserva nas mesmas condições (`config.reserva.exigePreco`, F5b, 1.0). A chave é `identidade:modelo` e o preço
 * vale se há vigência que já começou. Diz a variável, nunca o valor dela.
 */
function exigirPrecoDosModelos(config: LLMConfig, adaptador: ModelAdapter, precos: TabelaDePrecos | undefined, agora: Date): void {
  const semPreco = (identidade: string, modelo: string): boolean => precoDoModelo(chaveDoPreco(identidade, modelo), agora, precos) === undefined
  const doPrincipal =
    config.exigePreco === true
      ? PERFIS.filter((perfil) => semPreco(adaptador.identidade, config.modelo?.modelos[perfil] ?? '')).map((perfil) => config.modelo?.variaveisDosModelos?.[perfil] ?? 'LLM_MODELO')
      : []
  const dosMenores = Object.entries(config.modelosMenores ?? {})
    .filter(([, modelo]) => semPreco(adaptador.identidade, modelo))
    .map(([perfil]) => `LLM_MODELO_MENOR_${perfil.toUpperCase()}`)
  const grupos: readonly (readonly [readonly string[], string])[] = [
    [doPrincipal, MOTIVO_MODELO_SEM_PRECO],
    [dosMenores, MOTIVO_MODELO_MENOR_SEM_PRECO],
    [variaveisDaReservaSemPreco(config.reserva, semPreco), MOTIVO_MODELO_DA_RESERVA_SEM_PRECO],
  ]
  const variaveis = [...new Set(grupos.flatMap(([citadas]) => citadas))].sort()
  if (variaveis.length === 0) return
  throw new InvalidConfigError(
    variaveis,
    grupos.filter(([citadas]) => citadas.length > 0).map(([, motivo]) => motivo),
  )
}

/** As variáveis dos modelos da reserva que não têm preço na identidade dela, ou nenhuma se a reserva não exige (`local`, o falso, sem reserva). */
function variaveisDaReservaSemPreco(reserva: ReservaConfig | undefined, semPreco: (identidade: string, modelo: string) => boolean): string[] {
  if (reserva?.exigePreco !== true) return []
  return PERFIS.filter((perfil) => semPreco(reserva.identidade, reserva.modelo?.modelos[perfil] ?? '')).map((perfil) => reserva.modelo?.variaveisDosModelos?.[perfil] ?? 'LLM_RESERVA_MODELO')
}

/** As opções do adaptador falso, as do principal e as da reserva: a espera simulada, os tokens informados e a falha sob comando. A identidade, só a da reserva (`falso-reserva`). */
function opcoesDoFalso(config: LLMConfig, identidade?: string): FakeAdapterOptions {
  // `IA_FALHA_FALSA` diz qual dos dois falsos falha: o principal não leva identidade, e a reserva sim.
  const falha = config.falhaFalsa?.destino === (identidade === undefined ? 'principal' : 'reserva') ? config.falhaFalsa.falha : undefined
  return {
    ...(falha === undefined ? {} : { falha }),
    ...(identidade === undefined ? {} : { identidade }),
    ...(config.latenciaFalsaMs === undefined ? {} : { latenciaMs: config.latenciaFalsaMs }),
    ...(config.latenciaFalsaMsPadrao === undefined ? {} : { latenciaMsPadrao: config.latenciaFalsaMsPadrao }),
    ...(config.tokensFalsos === undefined ? {} : { tokens: config.tokensFalsos }),
  }
}

/** O adaptador que `IA_ADAPTADOR` escolhe, sem a resiliência: a única conta de qual é, e que `createLLMGateway` e `destinoDoAdaptador` dividem. */
function adaptadorInterno(config: LLMConfig): ModelAdapter {
  if (config.adaptador === 'openai_compat' && config.modelo === undefined) throw new InvalidConfigError(['LLM_BASE_URL', 'LLM_MODELO'])
  // A latência simulada é só do adaptador falso (teste de carga, regra 80, item 11): o do provedor tem a do provedor.
  if (config.modelo !== undefined) return new OpenAICompatAdapter(config.modelo)
  return new FakeAdapter(opcoesDoFalso(config))
}

/**
 * O adaptador do provedor de reserva (F5b, 1.0), sem a resiliência, ou nenhum quando a reserva não está configurada: o `openai_compat` com o endereço, a chave e o modelo dela, ou o falso com a
 * identidade dela (`falso-reserva`). Quem o põe no caminho, com a conferência da D62 e o limitador próprios, é o `main-worker` (2.0); nenhuma chamada vai a ele antes da 4.0.
 */
export function adaptadorDaReserva(config: LLMConfig): ModelAdapter | undefined {
  const { reserva } = config
  if (reserva === undefined) return undefined
  if (reserva.modelo !== undefined) return new OpenAICompatAdapter(reserva.modelo)
  return new FakeAdapter(opcoesDoFalso(config, reserva.identidade))
}

/**
 * Para onde a configuração manda o conteúdo (a origem, o envio externo e o provedor, o modelo de cada perfil), **sem montar o gateway**: é o que a linha
 * estimada da execução interrompida lê (`consumoEstimadoDaInterrompida`). Sai da mesma conta de `createLLMGateway`, e por isso não diverge do que a
 * chamada de verdade registraria.
 */
export function destinoDoAdaptador(config: LLMConfig): DestinoDoAdaptador {
  const interno = adaptadorInterno(config)
  return { origem: interno.origem, envio: interno.envio, identidade: interno.identidade, modeloDoPerfil: (perfil) => interno.modeloDoPerfil(perfil) }
}
