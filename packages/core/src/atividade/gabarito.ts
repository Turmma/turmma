import type { EstadoDeEntrega, QuestaoObjetiva } from '@educa/shared'

/**
 * O gabarito de uma atividade, como o lote o lê (correcao-e-atencao, 4.0; Tech Spec, seções 1, 5.2 e 5.7; D56). O do artefato é o que o modelo escreveu e **não muda**; o **efetivo** é o último
 * `gabarito_corrigido` de cada questão (um professor o corrigiu); e o **do lote** é o com que aquele lote foi corrigido (`entrega.gabarito`, nulo no lote de antes da F6d). Tudo aqui é função pura:
 * quem lê o banco é o `GabaritoRepository`. Nada daqui é nota (D46) nem toca texto sobre aluno.
 *
 * `questao` é o número da questão, a partir de 1; `alternativa`, o índice, de 0 a 3.
 */

/** Uma correção do gabarito: a questão e a alternativa que passou a ser a certa. A lista chega **da mais antiga para a mais nova** (pelo `id`, que é `uuidv7`): a última da questão vale. */
export interface RegistroDoGabarito {
  readonly questao: number
  readonly alternativa: number
}

/** Uma correção do gabarito com a data em que foi feita: o que a explicação do aluno e a visualização do artefato dizem ("corrigido em …"). */
export interface CorrecaoDatada extends RegistroDoGabarito {
  readonly corrigidoEm: Date
}

/**
 * O gabarito **efetivo**: o do artefato, com cada questão trocada pelo último registro dela. Registro de questão que a atividade não tem não muda nada. O artefato adaptado lê os registros do
 * original, que o repository já resolveu: aqui só chega a lista.
 */
export function gabaritoEfetivo(doArtefato: readonly number[], registros: readonly RegistroDoGabarito[]): number[] {
  const ultimo = new Map<number, number>()
  for (const { questao, alternativa } of registros) ultimo.set(questao, alternativa)
  return doArtefato.map((gabarito, indice) => ultimo.get(indice + 1) ?? gabarito)
}

/** O gabarito do lote: o gravado nele, ou, no lote de antes da F6d (`null`), o do artefato. */
export function gabaritoDoLote(gravado: readonly number[] | null, doArtefato: readonly number[]): readonly number[] {
  return gravado ?? doArtefato
}

/** Os gabaritos de duas leituras são o mesmo? Mesmo tamanho e mesma alternativa em cada questão. */
export function mesmoGabarito(a: readonly number[], b: readonly number[]): boolean {
  return a.length === b.length && a.every((alternativa, indice) => alternativa === b[indice])
}

/** O gabarito de cada questão do artefato, na ordem. */
export function gabaritoDoArtefato(questoes: readonly Pick<QuestaoObjetiva, 'gabarito'>[]): number[] {
  return questoes.map((questao) => questao.gabarito)
}

/** As questões com o gabarito dado no lugar do que o modelo escreveu: o que a conta e o relatório do lote leem. */
export function comOGabarito(questoes: readonly QuestaoObjetiva[], gabarito: readonly number[]): QuestaoObjetiva[] {
  return questoes.map((questao, indice) => ({ ...questao, gabarito: gabarito[indice] ?? questao.gabarito }))
}

/**
 * O lote **vigente** (o pendente, senão o aprovado: o que vale ou está para valer) não está no gabarito efetivo? É o que a tela chama de "Corrigir de novo". O lote rejeitado, o substituído e a
 * aplicação sem lote não são vigentes: não há o que estar desatualizado.
 */
export function gabaritoDesatualizado(estadoDoLoteDaTela: EstadoDeEntrega | null, gravadoNoLote: readonly number[] | null, doArtefato: readonly number[], registros: readonly RegistroDoGabarito[]): boolean {
  if (estadoDoLoteDaTela !== 'pendente' && estadoDoLoteDaTela !== 'aprovada') return false
  return !mesmoGabarito(gabaritoDoLote(gravadoNoLote, doArtefato), gabaritoEfetivo(doArtefato, registros))
}

/**
 * Quando um professor corrigiu o gabarito da questão `numero` **no lote que o aluno lê** (correcao-e-atencao, 9.0; Tech Spec, seção 5.7). Só há data onde o gabarito do lote difere do do artefato (é o que a explicação escrita
 * para o gabarito anterior não acompanha). A data é a da última correção da questão **para a alternativa que o lote tem**, feita até o instante `ate` (a aprovação do lote): uma correção posterior, que o aluno ainda não lê, não
 * muda o que ele vê. Sem correção que explique a diferença, `undefined`.
 */
export function gabaritoCorrigidoEm(numero: number, doLote: readonly number[], doArtefato: readonly number[], correcoes: readonly CorrecaoDatada[], ate: Date): Date | undefined {
  const alternativa = doLote[numero - 1]
  if (alternativa === doArtefato[numero - 1]) return undefined
  return correcoes.findLast((correcao) => correcao.questao === numero && correcao.alternativa === alternativa && correcao.corrigidoEm <= ate)?.corrigidoEm
}
