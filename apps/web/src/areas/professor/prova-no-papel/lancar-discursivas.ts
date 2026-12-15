import { ErrorCode, type CorrecaoDaDiscursivaNoPapel, type DiscursivasDoAlunoNoPapelResponse, type FolhasResponse, type LancarDiscursivaRequest } from '@educa/shared'
import { ApiError } from '../../../api/client'
import { AVISO_SEM_DEVOLUTIVA, textoDaFalhaDeSalvar } from '../atividades/corrigir'
import { alunosDoAcompanhamento, type ComNomeNaTela } from '../atividades/prova-online'

/**
 * A regra da tela "Lançar as discursivas" (assistente-e-papel-na-discursiva; RF5; Tech Spec §4, §5 "Lançar" e §9), sem tela e sem rede: quem entra, em quem a tela abre, o que a professora já marcou, o que se salva e o que a tela diz.
 * **O texto do aluno não existe aqui** (D55; regra 70, item 2a): a professora lê a folha e marca. Nenhuma frase fala em nota, conceito ou pontuação.
 */

export type DiscursivaDoPapel = DiscursivasDoAlunoNoPapelResponse['discursivas'][number]

export type AlunoDoLancamento = ComNomeNaTela<FolhasResponse['alunos'][number]>

/** O que a professora marcou e escreveu numa discursiva e ainda não salvou. `emBranco` é o aluno que não respondeu: não há nível a marcar. */
export interface RascunhoDoLancamento {
  readonly niveis: readonly (number | null)[]
  readonly devolutiva: string
  readonly emBranco: boolean
}

/**
 * Quem tem discursiva a lançar: os alunos do lote, que são os que a API devolve com a contagem das lançadas (só na prova encerrada). Em ordem de nome, e os homônimos distinguidos como no painel da prova, porque o "(1 de 2)" é contado
 * na turma inteira.
 */
export function alunosDoLancamento(alunos: FolhasResponse['alunos']): readonly AlunoDoLancamento[] {
  return alunosDoAcompanhamento(alunos).filter(({ aluno }) => aluno.discursivas !== undefined)
}

const falta = ({ aluno }: AlunoDoLancamento): boolean => aluno.discursivas !== undefined && aluno.discursivas.lancadas < aluno.discursivas.total

export function quantosFaltam(alunos: readonly AlunoDoLancamento[]): number {
  return alunos.filter(falta).length
}

/** Em quem a tela abre: o primeiro que ainda tem discursiva sem lançamento; com tudo lançado, o primeiro da lista. */
export function primeiroQueFalta(alunos: readonly AlunoDoLancamento[]): string | undefined {
  return (alunos.find(falta) ?? alunos[0])?.aluno.alunoId
}

/** A chave do rascunho: o aluno e o número, para o que foi marcado num nunca aparecer no outro. */
export const chaveDoRascunho = (alunoId: string, numero: number): string => `${alunoId}:${String(numero)}`

/** O que a tela mostra de uma discursiva sem rascunho: o que já foi lançado, ou nada marcado. */
export function rascunhoDoLancamento({ questao, correcao }: DiscursivaDoPapel): RascunhoDoLancamento {
  return {
    niveis: questao.rubrica.criterios.map((_, indice) => correcao?.niveis?.[indice] ?? null),
    devolutiva: correcao?.devolutiva ?? '',
    emBranco: correcao?.niveis === null,
  }
}

/** Dá para salvar: em branco, ou um nível em cada critério. */
export function isCompleta({ emBranco, niveis }: RascunhoDoLancamento): boolean {
  return emBranco || niveis.every((nivel) => nivel !== null)
}

/** O corpo do pedido: os níveis (nulo na em branco) e a devolutiva, nula quando vazia ou só de espaços. */
export function pedidoDoLancamento({ emBranco, niveis, devolutiva }: RascunhoDoLancamento): LancarDiscursivaRequest {
  return { niveis: emBranco ? null : niveis.flatMap((nivel) => (nivel === null ? [] : [nivel])), devolutiva: devolutiva.trim() === '' ? null : devolutiva }
}

/** O que está marcado difere do que o servidor tem. A que nunca foi lançada é sempre diferença. */
function mudou(correcao: CorrecaoDaDiscursivaNoPapel | undefined, pedido: LancarDiscursivaRequest): boolean {
  if (correcao === undefined) return true
  return JSON.stringify(correcao.niveis) !== JSON.stringify(pedido.niveis) || correcao.devolutiva !== pedido.devolutiva
}

/** A aprovada só se lê: ela muda reabrindo, e não pelo salvar. */
export const isAprovada = ({ correcao }: DiscursivaDoPapel): boolean => correcao?.aprovada === true

export interface EstadoDoAluno {
  /** As discursivas que o "Salvar" manda: completas e diferentes do que está gravado. */
  readonly aSalvar: readonly { readonly numero: number; readonly pedido: LancarDiscursivaRequest }[]
  /** Alguma ainda não aprovada está sem nível em algum critério (e não está em branco). */
  readonly faltaMarcar: boolean
}

export function estadoDoAluno(discursivas: readonly DiscursivaDoPapel[], rascunhoDe: (discursiva: DiscursivaDoPapel) => RascunhoDoLancamento): EstadoDoAluno {
  const abertas = discursivas.filter((discursiva) => !isAprovada(discursiva)).map((discursiva) => ({ discursiva, rascunho: rascunhoDe(discursiva) }))
  return {
    aSalvar: abertas
      .filter(({ rascunho }) => isCompleta(rascunho))
      .map(({ discursiva, rascunho }) => ({ discursiva, pedido: pedidoDoLancamento(rascunho) }))
      .filter(({ discursiva, pedido }) => mudou(discursiva.correcao, pedido))
      .map(({ discursiva, pedido }) => ({ numero: discursiva.numero, pedido })),
    faltaMarcar: abertas.some(({ rascunho }) => !isCompleta(rascunho)),
  }
}

/** Salvar não trava por falta de devolutiva: avisa que o aluno verá só os níveis. Na em branco a devolutiva é só o que a professora quiser dizer. */
export function avisoDoLancamento(rascunho: RascunhoDoLancamento): string | undefined {
  return !rascunho.emBranco && isCompleta(rascunho) && rascunho.devolutiva.trim() === '' ? AVISO_SEM_DEVOLUTIVA : undefined
}

export const TITULO_DO_LANCAMENTO = 'Lançar as discursivas'
export const ROTULO_DE_SALVAR_E_IR_AO_ALUNO = 'Salvar e ir para o próximo aluno'
export const ROTULO_DE_IR_AO_ALUNO = 'Ir para o próximo aluno'
export const ROTULO_DE_SALVAR_O_ULTIMO = 'Salvar e voltar à correção'
export const ROTULO_DE_VOLTAR_DO_ULTIMO = 'Voltar à correção'
export const ROTULO_DO_ALUNO_ANTERIOR = 'Anterior'
export const ROTULO_DE_DEIXAR_PARA_DEPOIS = 'Deixar para depois'
export const ROTULO_DA_EM_BRANCO = 'Em branco (o aluno não respondeu)'

/** O botão principal diz o que vai acontecer: salvar e ir, só ir (nada a salvar), ou, no último, voltar à correção. */
export function rotuloDoSalvar(salvando: boolean, vaiSalvar: boolean, ultimo: boolean): string {
  if (salvando) return 'Salvando…'
  if (vaiSalvar) return ultimo ? ROTULO_DE_SALVAR_O_ULTIMO : ROTULO_DE_SALVAR_E_IR_AO_ALUNO
  return ultimo ? ROTULO_DE_VOLTAR_DO_ULTIMO : ROTULO_DE_IR_AO_ALUNO
}

/** O porquê do botão e o próximo passo, ditos ao lado dele. `faltam` é a conta da API, por aluno. */
export function porqueDoSalvar(faltaMarcar: boolean, faltam: number, ultimo: boolean): string {
  if (faltaMarcar) return 'Marque um nível em cada critério, ou “Em branco”, para salvar.'
  const quantos = faltam === 0 ? 'Todos os alunos têm as discursivas lançadas.' : faltam === 1 ? 'Falta 1 aluno.' : `Faltam ${String(faltam)} alunos.`
  return ultimo ? `${quantos} Este é o último da lista: depois dele, volte à correção para aprovar.` : quantos
}

/** "Aluno 2 de 6". */
export const posicaoDoAluno = (posicao: number, total: number): string => `Aluno ${String(posicao)} de ${String(total)}`

export const TITULO_DO_LOTE_VAZIO = 'Nenhum aluno para lançar'
export const DESCRICAO_DO_LOTE_VAZIO = 'Só entra quem teve a folha lida ou a presença marcada, e depois de a prova ser encerrada. Volte à correção, ou encerre a prova na “Prova no papel” da atividade.'
export const TITULO_DO_LANCAMENTO_INDISPONIVEL = 'Este lançamento não está disponível'
export const DESCRICAO_DO_LANCAMENTO_INDISPONIVEL = 'Pode ser que a turma não seja mais sua, que a prova não seja no papel ou que o endereço esteja errado.'
export const TEXTO_DA_APROVADA_NO_PAPEL = 'Correção aprovada: o aluno a lê. Para mudar, use “Rever correção”.'
export const TEXTO_DA_REABERTA_NO_PAPEL = 'Correção reaberta. O aluno segue lendo a versão anterior até você aprovar de novo.'
export const EFEITO_DE_REVER_NO_PAPEL = 'Você muda o nível e a devolutiva nesta tela, e a versão anterior não se apaga. Fica registrado que você reabriu esta correção, com a data e a hora.'
export const TEXTO_DA_CORRECAO_APROVADA_NO_MEIO = 'A correção foi aprovada enquanto você lançava. Reabra para corrigir.'

/** A linha de situação de uma discursiva: aprovada, reaberta agora há pouco, ou o aviso da devolutiva vazia. */
export function situacaoDaDiscursiva(aprovada: boolean, reaberta: boolean, rascunho: RascunhoDoLancamento): string | undefined {
  if (aprovada) return TEXTO_DA_APROVADA_NO_PAPEL
  return reaberta ? TEXTO_DA_REABERTA_NO_PAPEL : avisoDoLancamento(rascunho)
}

/** O que a tela diz quando salvar uma discursiva falha: nunca o código. */
export function textoDaFalhaDoLancamento(erro: unknown): string {
  if (erro instanceof ApiError && erro.codigo === ErrorCode.CONFLITO) return TEXTO_DA_CORRECAO_APROVADA_NO_MEIO
  return textoDaFalhaDeSalvar(erro)
}
