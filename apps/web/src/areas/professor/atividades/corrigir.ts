import { countCaracteres, ErrorCode, MAXIMO_DA_DEVOLUTIVA, type CorrigirRespostaDiscursivaRequest, type QuestaoParaCorrigir, type RespostasDiscursivasResponse } from '@educa/shared'
import { ApiError, errorMessage, isSalvamentoIncerto } from '../../../api/client'
import { formatNumber, formatQuantity } from '../../../format'

/**
 * A regra da tela Corrigir (discursiva-e-redacao, 13.0; RF12, RF13, RF14; Tech Spec §4 e §5.5), sem tela e sem rede: qual resposta abre, o que a professora já marcou, quando se pode salvar, o que a tela diz e o que ela manda. **Nada aqui lê o texto do
 * aluno para julgá-lo** (D55; regra 70, item 2a): o sistema organiza, e o nível e a devolutiva são só da professora. Nenhuma frase fala em nota, conceito ou pontuação.
 */

export type RespostaParaCorrigir = RespostasDiscursivasResponse['respostas'][number]

/** O que a professora marcou e escreveu numa resposta e ainda não salvou: um nível por critério (`null` é o critério sem marca) e a devolutiva. */
export interface Rascunho {
  readonly niveis: readonly (number | null)[]
  readonly devolutiva: string
}

/** O número da questão no endereço: de 1 a 20, inteiro e sem enfeite. O que não é isso é o endereço errado, e a tela diz que a correção não está disponível. */
export function numeroDoEndereco(texto: string): number | undefined {
  return /^([1-9]|1\d|20)$/.test(texto) ? Number(texto) : undefined
}

/** Espera correção: a resposta escrita que ainda não tem nenhuma. A em branco não espera nada (D33; RF14), mesmo que a professora queira escrever uma devolutiva. */
export function esperaCorrecao(resposta: RespostaParaCorrigir): boolean {
  return !resposta.emBranco && resposta.correcao === undefined
}

/** A resposta em que a tela abre: a primeira que espera correção; se todas já têm, a primeira da lista (RF12: volta de onde parou). */
export function posicaoDaPrimeiraPendente(respostas: readonly RespostaParaCorrigir[]): number {
  const posicao = respostas.findIndex(esperaCorrecao)
  return posicao === -1 ? 0 : posicao
}

/** O que a tela mostra ao abrir uma resposta: o que já está gravado nela, ou nada marcado. A em branco não tem rubrica para marcar. */
export function rascunhoDaResposta(resposta: RespostaParaCorrigir, questao: QuestaoParaCorrigir): Rascunho {
  const gravados = resposta.correcao?.niveis ?? undefined
  return {
    niveis: resposta.emBranco ? [] : questao.rubrica.criterios.map((_, indice) => gravados?.[indice] ?? null),
    devolutiva: resposta.correcao?.devolutiva ?? '',
  }
}

/** Todo critério tem um nível marcado. */
export function rubricaCompleta(rascunho: Rascunho): boolean {
  return rascunho.niveis.length > 0 && rascunho.niveis.every((nivel) => nivel !== null)
}

/** A devolutiva cabe no teto do formato, contada por pontos de código, como a API conta. */
export function devolutivaCabe(devolutiva: string, questao: QuestaoParaCorrigir): boolean {
  return countCaracteres(devolutiva) <= MAXIMO_DA_DEVOLUTIVA[questao.formato]
}

/** A devolutiva cortada no teto do formato: o que passa dele não entra, e o emoji conta 1. */
export function limitarADevolutiva(texto: string, questao: QuestaoParaCorrigir): string {
  const teto = MAXIMO_DA_DEVOLUTIVA[questao.formato]
  return countCaracteres(texto) <= teto ? texto : Array.from(texto).slice(0, teto).join('')
}

const semDevolutiva = (rascunho: Rascunho): boolean => rascunho.devolutiva.trim() === ''

/** Só a resposta escrita tem o que marcar, e ela só salva com um nível em cada critério. A em branco salva só a devolutiva, e sem devolutiva e sem correção anterior não há o que salvar. */
export function haOQueSalvar(resposta: RespostaParaCorrigir, rascunho: Rascunho): boolean {
  if (!resposta.emBranco) return rubricaCompleta(rascunho)
  return !semDevolutiva(rascunho) || resposta.correcao !== undefined
}

/** O que o pedido leva: um nível por critério (`null` na em branco) e a devolutiva, nula quando vazia. */
export function pedidoDeCorrecao(resposta: RespostaParaCorrigir, rascunho: Rascunho): CorrigirRespostaDiscursivaRequest {
  return { niveis: resposta.emBranco ? null : rascunho.niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: semDevolutiva(rascunho) ? null : rascunho.devolutiva }
}

export const AVISO_SEM_DEVOLUTIVA = 'Sem devolutiva: o aluno verá só os níveis que você marcou. Você pode salvar assim.'

/** Salvar não trava por falta de devolutiva: avisa, e o aluno verá só os níveis. A em branco não leva o aviso, porque nela a devolutiva é só o que a professora quiser dizer. */
export function avisoDaDevolutivaVazia(resposta: RespostaParaCorrigir, rascunho: Rascunho): string | undefined {
  return !resposta.emBranco && rubricaCompleta(rascunho) && semDevolutiva(rascunho) ? AVISO_SEM_DEVOLUTIVA : undefined
}

/** O que o contador da devolutiva diz: quanto já tem e o teto do formato. */
export function textoDoContadorDaDevolutiva(devolutiva: string, questao: QuestaoParaCorrigir): string {
  return `${formatNumber(countCaracteres(devolutiva))} de ${formatQuantity(MAXIMO_DA_DEVOLUTIVA[questao.formato], 'caractere', 'caracteres')}`
}

export const ROTULO_DE_CORRIGIR = 'Corrigir'
export const ROTULO_DE_SALVAR_E_IR = 'Salvar e ir para a próxima'
export const ROTULO_DE_IR_SEM_SALVAR = 'Ir para a próxima'
export const ROTULO_DE_SALVAR_A_ULTIMA = 'Salvar e voltar à correção'
export const ROTULO_DE_VOLTAR_SEM_SALVAR = 'Voltar à correção'
export const ROTULO_DE_SALVANDO = 'Salvando…'
export const ROTULO_DA_ANTERIOR = 'Anterior'
export const ROTULO_DE_VOLTAR_A_CORRECAO = 'Voltar para a correção'

/** O nome da resposta na cega: o número da lista, e nunca o aluno. */
export const tituloDaResposta = (ordem: number): string => `Resposta ${String(ordem)}`
/** Onde a professora está na lista da questão. */
export const posicaoNaLista = (ordem: number, total: number): string => `${String(ordem)} de ${String(total)}`

export const TEXTO_DA_RESPOSTA_EM_BRANCO = 'Sem resposta: o aluno abriu a prova e não escreveu nada nesta questão.'
export const TEXTO_DA_CEGA = 'Correção às cegas: o nome do aluno aparece quando todas as discursivas da atividade estiverem corrigidas.'
export const TEXTO_DA_APROVADA = 'Esta correção já foi aprovada. O aluno a lê, e ela não muda por esta tela.'
export const TEXTO_DE_RESPOSTA_QUE_SAIU = 'Esta resposta não está mais na lista. A tela abriu a primeira que espera correção.'

/** O vazio: ninguém abriu a prova, e então não há o que corrigir. */
export const TITULO_DO_VAZIO = 'Nenhuma resposta nesta questão'
export const DESCRICAO_DO_VAZIO = 'Nenhum aluno abriu a prova desta atividade. Quando alguém abrir e a atividade for encerrada, as respostas aparecem aqui.'

/** A correção que não está disponível: a atividade ainda aberta, a turma que não é mais sua, a questão que não existe ou o endereço errado. */
export const TITULO_DA_INDISPONIVEL = 'Esta correção não está disponível'
export const DESCRICAO_DA_INDISPONIVEL = 'Pode ser que a atividade ainda esteja aberta, que a questão não seja discursiva, que a turma não seja mais sua ou que o endereço esteja errado. As respostas aparecem aqui depois que você encerra a atividade.'

/** A falha de salvar que não diz se gravou: a tela mantém o que foi escrito e deixa salvar de novo, que é seguro (a mesma linha é atualizada). */
export const TEXTO_DO_SALVAMENTO_INCERTO = 'Não foi possível confirmar se a correção desta resposta foi salva, e ela pode ter sido. O que você marcou e escreveu continua aqui. Salve de novo.'

/** O que a tela diz quando salvar falha: a dúvida de gravação, ou a frase do catálogo, que não fala em nenhuma resposta nem aluno. */
export function textoDaFalhaDeSalvar(erro: unknown): string {
  if (isSalvamentoIncerto(erro)) return TEXTO_DO_SALVAMENTO_INCERTO
  if (erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO) return 'A correção mudou desde que você abriu esta resposta. Volte à correção e abra de novo.'
  return errorMessage(erro)
}

/** Quantas respostas da questão ainda esperam o nível, para a tela de Revisar dizer ao lado de "Corrigir". */
export function textoDasPendentes(pendentes: number): string {
  return pendentes === 0 ? 'Todas corrigidas' : pendentes === 1 ? 'Falta 1 resposta' : `Faltam ${formatNumber(pendentes)} respostas`
}

/** O que a tela decide de uma resposta aberta, a partir do que a professora marcou: se há o que salvar, se falta marcar, se a devolutiva passou do teto, o aviso da devolutiva vazia. */
export interface EstadoDaCorrecao {
  readonly aprovada: boolean
  readonly vaiSalvar: boolean
  readonly faltaMarcar: boolean
  readonly devolutivaLonga: boolean
  readonly aviso: string | undefined
}

/** A resposta já aprovada só se lê: não há o que salvar nem o que marcar. */
export function estadoDaCorrecao(resposta: RespostaParaCorrigir, rascunho: Rascunho, questao: QuestaoParaCorrigir): EstadoDaCorrecao {
  const aprovada = resposta.correcao?.aprovada === true
  const vaiSalvar = !aprovada && haOQueSalvar(resposta, rascunho)
  const faltaMarcar = !aprovada && !resposta.emBranco && !rubricaCompleta(rascunho)
  return { aprovada, vaiSalvar, faltaMarcar, devolutivaLonga: !devolutivaCabe(rascunho.devolutiva, questao), aviso: avisoDaDevolutivaVazia(resposta, rascunho) }
}

/** O botão principal diz o que vai acontecer: salvar e ir, só ir (nada a salvar), ou, na última, voltar à correção. */
export function rotuloDoPrincipal(salvando: boolean, vaiSalvar: boolean, ultima: boolean): string {
  if (salvando) return ROTULO_DE_SALVANDO
  if (vaiSalvar) return ultima ? ROTULO_DE_SALVAR_A_ULTIMA : ROTULO_DE_SALVAR_E_IR
  return ultima ? ROTULO_DE_VOLTAR_SEM_SALVAR : ROTULO_DE_IR_SEM_SALVAR
}

/** O porquê do botão, dito ao lado dele: o que falta para salvar, ou quantas respostas ainda esperam. */
export function porqueDoBotao(estado: EstadoDaCorrecao, faltam: number): string {
  if (estado.faltaMarcar) return 'Marque um nível em cada critério para salvar.'
  if (estado.devolutivaLonga) return 'A devolutiva passou do teto.'
  return faltam === 0 ? 'Todas as respostas desta questão têm correção.' : faltam === 1 ? 'Falta 1 resposta.' : `Faltam ${String(faltam)} respostas.`
}

/** O título da tela e o da aba: a redação não tem número; a discursiva, sim, e o endereço sem número é a correção que não está disponível. */
export function tituloDaTela(questao: QuestaoParaCorrigir | undefined, numero: number | undefined): string {
  if (questao?.formato === 'redacao') return 'Corrigir a redação'
  return numero === undefined ? 'Corrigir a questão' : `Corrigir a questão ${String(numero)}`
}

/** A leitura que a API respondeu como a correção que não existe: aplicação aberta, turma de outra pessoa, número que não é de discursiva. */
export function leituraNaoEncontrada(erro: unknown): boolean {
  return erro instanceof ApiError && erro.codigo === ErrorCode.NAO_ENCONTRADO
}
