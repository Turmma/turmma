import type { TarefaDeIa } from '@educa/shared'
import { custoDaChamada, type PrecoDoModelo } from './consumo.js'
import type { GastoAnterior, LimiteDaExecucao } from './gasto-da-execucao.js'
import type { Perfil } from './perfis.js'
import type { TaskDefinition } from './task.js'
import { piorEntradaDaTarefa, tokensDoPedido } from './teto-de-entrada.js'

/**
 * O turno do Tutor nunca vai ao modelo menor (D36, regra 30, item 11): liberar pede a medida de risco à vida e a suíte de recusa de `docs/avaliacao-de-modelos.md`, e uma decisão
 * registrada. Sem vaga, ele termina `IA_INDISPONIVEL`, e quem responde é a regra fixa da D36 quando ela se aplica.
 *
 * A classificação do material também não desce a modelo menor **sem medida** (classificacao-bncc, Tech Spec §5, "Degradação do lote"): a taxa mínima de `docs/aia/diagnostico-por-habilidade.md` é
 * medida no modelo do perfil, e o menor não a atingiu em lugar nenhum. Sem vaga, o lote espera: a execução volta a `pendente` e o job é adiado.
 *
 * É daqui que o limite de passos lê quantas voltas a tarefa tem (`passosDoPiorCaminho`): 6 com o degrau, 4 sem ele.
 */
export const TAREFAS_SEM_MODELO_MENOR: ReadonlySet<TarefaDeIa> = new Set<TarefaDeIa>(['turno_do_tutor', 'classificar_secoes'])

/** No máximo duas voltas por destino (a primeira e a repetição por saída inválida): o principal e a reserva. */
const VOLTAS_POR_DESTINO = 2
/** Num destino com degrau, cada volta é o principal (que o 429 recusou) e o menor. */
const CHAMADAS_POR_VOLTA_COM_MENOR = 2

/** `passos` da tarefa: o pior caminho legítimo, volta a volta. 6 com o modelo menor (duas voltas de principal e menor, e duas na reserva), 4 sem ele (duas no principal e duas na reserva). */
export function passosDoPiorCaminho(tarefa: Pick<TaskDefinition<never, unknown>, 'nome'>): number {
  const voltasDoPrincipal = VOLTAS_POR_DESTINO * (TAREFAS_SEM_MODELO_MENOR.has(tarefa.nome) ? 1 : CHAMADAS_POR_VOLTA_COM_MENOR)
  return voltasDoPrincipal + VOLTAS_POR_DESTINO
}

/**
 * O preço-teto por perfil (Joaquim, 16/12/2026), em milionésimos de real por mil tokens: R$ 2 e R$ 8 por milhão de tokens de entrada e de saída no `rapido`, R$ 10 e R$ 40 nos outros. Vale onde o
 * modelo que recebe o passo não tem preço em `PRECO_DOS_MODELOS` (D14: sem preço, a conta nunca é a menor) e é o preço a que o `custoMicros` de cada tarefa foi calculado. ⚠️ NÃO VERIFICADO: não são preços
 * de provedor; revistos com a F5c, quando houver modelo real (`TODO.md`).
 */
export const PRECO_TETO_POR_PERFIL: Readonly<Record<Perfil, PrecoDoModelo>> = {
  rapido: { entradaMicrosPorMilTokens: 2_000, saidaMicrosPorMilTokens: 8_000 },
  padrao: { entradaMicrosPorMilTokens: 10_000, saidaMicrosPorMilTokens: 40_000 },
  complexo: { entradaMicrosPorMilTokens: 10_000, saidaMicrosPorMilTokens: 40_000 },
  visao: { entradaMicrosPorMilTokens: 10_000, saidaMicrosPorMilTokens: 40_000 },
}

/** O pior caso de um passo: o pedido (com a correção, se for repetição) mais o teto de saída da tarefa, ao preço dado. */
export function custoDoPasso(tarefa: Pick<TaskDefinition<never, unknown>, 'maximoDeTokensDeSaida'>, tokensDoPedidoDoPasso: number, preco: PrecoDoModelo): number {
  return custoDaChamada({ tokensDeEntrada: tokensDoPedidoDoPasso, tokensDeSaida: tarefa.maximoDeTokensDeSaida }, preco)
}

/**
 * O passo cabe? `anterior.passos + daVolta.passos + 1 ≤ passos` e `anterior.custoMicros + daVolta.custoMicros + custoDoPasso ≤ custoMicros`: o gasto de antes (lido do banco), o desta volta (as chamadas que já saíram, na
 * memória: ainda não gravadas) e o pior caso do passo que vai sair. Os dois limites valem juntos.
 */
export function passoCabe(entrada: { readonly limite: LimiteDaExecucao; readonly anterior: GastoAnterior; readonly daVolta: GastoAnterior; readonly custoDoPasso: number }): boolean {
  const { limite, anterior, daVolta, custoDoPasso: doPasso } = entrada
  return anterior.passos + daVolta.passos + 1 <= limite.passos && anterior.custoMicros + daVolta.custoMicros + doPasso <= limite.custoMicros
}

/**
 * A correção no teto, como o gateway a monta na repetição (`buildMensagens`): a resposta anterior no tamanho que a tarefa pode devolver (o adaptador a corta em 6.000 caracteres) e os problemas, no máximo oito (`PROBLEMAS_MAXIMOS_NA_REPETICAO`), cada um num texto de 300
 * caracteres. Os problemas são texto fixo nosso ou a mensagem do schema; 300 caracteres é a premissa, **não verificada** contra a maior frase de `conferir` do catálogo (`packages/core/src/ia/README.md`); problema maior que isso custa mais que o pior caminho calculado, e a F5c, com saída real de modelo, a mede.
 */
function correcaoNoTeto(tarefa: Pick<TaskDefinition<never, unknown>, 'maximoDeTokensDeSaida'>): { readonly respostaAnterior: string; readonly problemas: readonly string[] } {
  const CARACTERES_POR_TOKEN = 4
  const PROBLEMAS = 8
  const CARACTERES_DO_PROBLEMA = 300
  return { respostaAnterior: 'a'.repeat(tarefa.maximoDeTokensDeSaida * CARACTERES_POR_TOKEN), problemas: Array.from({ length: PROBLEMAS }, () => 'a'.repeat(CARACTERES_DO_PROBLEMA)) }
}

/**
 * O custo do pior caminho legítimo da tarefa a um preço: o pior pedido válido em cada chamada (`piorEntradaDaTarefa`), a correção no teto onde há repetição, e a saída no teto. Com o degrau são 6 chamadas
 * (três sem correção e três com: a segunda volta do principal e do menor, e a repetição da reserva); sem ele, 4 (duas e duas). É o número que o `custoMicros` da tarefa cobre, escrito à mão, e que `limite-da-execucao.test.ts` confere.
 */
export function custoDoPiorCaminho<Entrada, Saida>(tarefa: TaskDefinition<Entrada, Saida>, preco: PrecoDoModelo): number {
  const entrada = piorEntradaDaTarefa(tarefa)
  const semCorrecao = custoDoPasso(tarefa, tokensDoPedido(tarefa, entrada), preco)
  const comCorrecao = custoDoPasso(tarefa, tokensDoPedido(tarefa, entrada, correcaoNoTeto(tarefa)), preco)
  const chamadasDeCadaTipo = passosDoPiorCaminho(tarefa) / 2
  return chamadasDeCadaTipo * (semCorrecao + comCorrecao)
}
