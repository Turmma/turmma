import { MOTIVOS_DE_DESTAQUE, type DiagnosticoGravado, type MotivoDeDestaque, type QuestaoObjetiva } from '@educa/shared'

/**
 * A correção de objetiva (D33, D46; `docs/aia/correcao-de-objetiva.md`): **uma conta**, pelo gabarito, sem modelo. Tudo
 * aqui é função pura sobre as respostas e o artefato. O que sai é contagem de questões e o diagnóstico por habilidade:
 * não existe nota, conceito nem pontuação convertida (D46), e nenhum texto sobre o aluno (D57, D66).
 *
 * `questao` é o número da questão, a partir de 1; `alternativa` e `gabarito`, o índice, de 0 a 3.
 */

/** A marca que o professor pôs na questão anulada da prova no papel: conta como respondida e errada, nunca como em branco (prova-no-papel, 7.0; Tech Spec §3). */
export const ANULADA = 'anulada'

/** O que uma questão respondida tem: o índice da alternativa marcada, ou `ANULADA`. */
export type RespostaDaQuestao = number | typeof ANULADA

/**
 * As respostas de uma tentativa: número da questão → índice da alternativa marcada, ou `ANULADA`. Questão em branco não tem entrada. A anulada tem, e por isso não é em branco, e como nunca é igual ao gabarito (um índice) é erro:
 * a conta do acerto e a do branco não precisam saber dela.
 */
export type RespostasDaTentativa = ReadonlyMap<number, RespostaDaQuestao>

export interface CorrecaoCalculada {
  readonly acertos: number
  readonly total: number
  readonly emBranco: number
  readonly porHabilidade: DiagnosticoGravado
}

/**
 * Compara as respostas com o gabarito. A habilidade sai na ordem em que aparece na atividade. A questão sem habilidade
 * (`habilidade: null`) conta numa linha à parte, com `codigo: null`: nunca soma à de um código (classificacao-bncc, 10.0;
 * correção 2026-11-20-leitura-de-habilidade-nula).
 */
export function corrigirTentativa(questoes: readonly QuestaoObjetiva[], respostas: RespostasDaTentativa): CorrecaoCalculada {
  const porHabilidade = new Map<string | null, { codigo: string | null; acertos: number; total: number }>()
  let acertos = 0
  let emBranco = 0
  questoes.forEach((questao, indice) => {
    const marcada = respostas.get(indice + 1)
    const acertou = marcada === questao.gabarito
    if (marcada === undefined) emBranco += 1
    if (acertou) acertos += 1
    const codigo = questao.habilidade?.codigo ?? null
    const habilidade = porHabilidade.get(codigo) ?? { codigo, acertos: 0, total: 0 }
    habilidade.total += 1
    if (acertou) habilidade.acertos += 1
    porHabilidade.set(habilidade.codigo, habilidade)
  })
  return { acertos, total: questoes.length, emBranco, porHabilidade: [...porHabilidade.values()] }
}

/**
 * Os limiares dos destaques. **São decisão de produto em aberto** (`CLAUDE.md`, "Indicadores de desempenho"; AIA da
 * correção, 1.8, item 4): ficam aqui, nomeados e testados, para trocar num lugar só.
 */

/** `fora_do_historico`: o histórico do aluno precisa somar pelo menos tantas questões em lotes aprovados. Menos que isso não é histórico. */
export const MINIMO_DE_QUESTOES_NO_HISTORICO = 5
/** `fora_do_historico`: a atividade precisa ter pelo menos tantas questões para a taxa dela se comparar com a do histórico. */
export const MINIMO_DE_QUESTOES_PARA_COMPARAR_COM_O_HISTORICO = 3
/** `fora_do_historico`: a distância, em fração de acertos (0,40 são 40 pontos percentuais), para cima ou para baixo. */
export const DISTANCIA_DO_HISTORICO = 0.4
/** Quantos lotes aprovados, dos mais recentes, formam o histórico. É também o teto da lista que o destaque aberto mostra. */
export const MAXIMO_DE_LOTES_NO_HISTORICO = 10

/** `padrao_de_erro`, mesma alternativa em todas: só com pelo menos tantas questões respondidas. */
export const MINIMO_DE_RESPOSTAS_PARA_MESMA_ALTERNATIVA = 4

/** `quaseTodosAcertaram`: a questão só ganha o fato com pelo menos tantos alunos corrigidos no lote. Menos que isso não é "quase todos" (D88). */
export const MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS = 5
/** `quaseTodosAcertaram`: esta fração dos corrigidos, ou mais, acertou a questão. */
export const FRACAO_QUE_E_QUASE_TODOS = 0.9

/** O acerto somado do próprio aluno nos lotes **aprovados** antes deste, na mesma disciplina. */
export interface HistoricoAprovado {
  readonly acertos: number
  readonly total: number
}

/**
 * A questão que quase todos os corrigidos acertaram (D88): `FRACAO_QUE_E_QUASE_TODOS` deles ou mais, com pelo menos `MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS` corrigidos. É fato sobre a **questão**, mostrado no relatório por
 * questão: nenhum aluno é destacado por errar justamente ela, e o destaque não compara o aluno com os colegas.
 */
export function quaseTodosAcertaram(acertos: number, corrigidos: number): boolean {
  if (corrigidos < MINIMO_DE_CORRIGIDOS_PARA_QUASE_TODOS) return false
  // A divisão é a mais próxima da fração: 9 de 10 dá exatamente 0,9, sem a folga que o produto pediria.
  return acertos / corrigidos >= FRACAO_QUE_E_QUASE_TODOS
}

function foraDoHistorico(correcao: CorrecaoCalculada, historico: HistoricoAprovado | undefined): boolean {
  if (historico === undefined || historico.total < MINIMO_DE_QUESTOES_NO_HISTORICO) return false
  if (correcao.total < MINIMO_DE_QUESTOES_PARA_COMPARAR_COM_O_HISTORICO) return false
  const distancia = Math.abs(correcao.acertos / correcao.total - historico.acertos / historico.total)
  // A folga cobre o erro de ponto flutuante: 0,8 − 0,4 não dá 0,4 exato.
  return distancia >= DISTANCIA_DO_HISTORICO - 1e-9
}

function mesmaAlternativaEmTodas(questoes: readonly QuestaoObjetiva[], respostas: RespostasDaTentativa, correcao: CorrecaoCalculada): boolean {
  // A anulada fica fora: não é uma alternativa que o aluno escolheu, e uma só no meio não desfaz o padrão das outras (prova-no-papel, 7.0).
  const marcadas = questoes.flatMap((_, indice) => {
    const resposta = respostas.get(indice + 1)
    return typeof resposta === 'number' ? [resposta] : []
  })
  if (marcadas.length < MINIMO_DE_RESPOSTAS_PARA_MESMA_ALTERNATIVA) return false
  // Se o gabarito é mesmo a mesma letra em todas, quem acertou tudo não tem padrão nenhum a conferir.
  return new Set(marcadas).size === 1 && correcao.acertos < marcadas.length
}

export interface TentativaParaDestacar {
  readonly questoes: readonly QuestaoObjetiva[]
  readonly respostas: RespostasDaTentativa
  readonly correcao: CorrecaoCalculada
  /** Ausente, ou curto demais, o destaque de histórico não dispara. */
  readonly historico?: HistoricoAprovado | undefined
  /**
   * Toda discursiva do aluno está sem linha ou só com espaço, tabulação e quebra de linha (discursiva-e-redacao, 6.0; RF14). **Ausente é verdadeiro**: a atividade sem discursiva não tem o que escrever, e a prova
   * em branco é a das objetivas, como sempre foi.
   */
  readonly discursivasEmBranco?: boolean | undefined
}

/**
 * Por que a correção de um aluno precisa ser aberta antes da aprovação (D33). Cada motivo é **fato sobre o trabalho**,
 * de lista fechada, e nenhum conclui sobre a pessoa (D57; AIA, N7): não há texto, rótulo nem suspeita gravada.
 *
 * - `em_branco`: **a prova inteira** sem resposta (D33): nenhuma objetiva respondida **e** nenhuma discursiva escrita. A redação escrita numa atividade sem objetiva (`total = 0`) não é prova em branco.
 * - `fora_do_historico`: a taxa de acertos ficou a `DISTANCIA_DO_HISTORICO` ou mais da taxa do próprio aluno nos lotes
 *   aprovados, para cima ou para baixo. Sem histórico suficiente não dispara, e não dispara na prova em branco, que já
 *   tem o motivo dela.
 * - `padrao_de_erro`: a mesma alternativa em todas as respondidas (com erro). **Nenhum motivo compara o aluno com os colegas**
 *   (D88): o que a turma quase toda acertou é fato da questão (`quaseTodosAcertaram`), e não destaca ninguém.
 */
export function destaquesDaTentativa({ questoes, respostas, correcao, historico, discursivasEmBranco = true }: TentativaParaDestacar): MotivoDeDestaque[] {
  const emBranco = correcao.emBranco === correcao.total && discursivasEmBranco
  const motivos = new Set<MotivoDeDestaque>()
  if (emBranco) motivos.add('em_branco')
  if (!emBranco && foraDoHistorico(correcao, historico)) motivos.add('fora_do_historico')
  if (mesmaAlternativaEmTodas(questoes, respostas, correcao)) motivos.add('padrao_de_erro')
  return MOTIVOS_DE_DESTAQUE.filter((motivo) => motivos.has(motivo))
}
