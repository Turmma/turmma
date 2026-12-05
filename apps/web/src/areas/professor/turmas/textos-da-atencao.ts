import {
  MAXIMO_DE_ALUNOS_NA_ATENCAO,
  MAXIMO_DE_ATIVIDADES_NA_ATENCAO,
  MAXIMO_DE_CONTESTACOES_NA_FICHA,
  MAXIMO_DE_HABILIDADES_NA_ATENCAO,
  MINIMO_DE_ATIVIDADES_NA_HABILIDADE,
  MINIMO_DE_QUESTOES_NA_HABILIDADE,
  type ContestacaoNaFicha,
  type CorrecaoDaEntregaNaFicha,
  type EntregaNaFicha,
  type MotivoDeAtencao,
  type SituacaoDaContestacao,
} from '@educa/shared'
import { formatDayAndMonth, formatDayAndTime, formatQuantity } from '../../../format'
import { letraDoGabarito } from '../atividades/aprovar'

/**
 * O que a seção "Precisam de atenção" da aba Alunos diz (atencao-na-turma, 9.0; RF1; D88): a regra, escrita para a professora saber
 * por que um nome está ali, e cada motivo como fato do trabalho (acerto e entrega). Nenhum texto fala de nota, média ou posição, nem
 * conclui sobre o aluno (regra 70, itens 2 e 7).
 */
export const TITULO_DA_ATENCAO = 'Precisam de atenção'
/** O critério sozinho é o que a ficha do aluno repete: de onde vêm os números ela já diz no alto (`ORIGEM_DA_FICHA`). */
export const CRITERIO_DA_ATENCAO = `Quem acertou menos da metade numa habilidade, em ao menos ${String(MINIMO_DE_ATIVIDADES_NA_HABILIDADE)} atividades e ${String(MINIMO_DE_QUESTOES_NA_HABILIDADE)} questões dela, ou não enviou uma atividade que já encerrou.`
export const REGRA_DA_ATENCAO = `${CRITERIO_DA_ATENCAO} Das correções aprovadas nas suas disciplinas.`
export const TEXTO_DA_ATENCAO_QUE_CARREGA = 'Carregando quem precisa de atenção…'
export const TEXTO_DA_ATENCAO_QUE_FALHOU = 'Não foi possível carregar quem precisa de atenção. Tente de novo em instantes.'
export const TITULO_SEM_NINGUEM_EM_ATENCAO = 'Ninguém precisa de atenção agora'
export const TEXTO_SEM_NINGUEM_EM_ATENCAO = 'Quem passar a cumprir a regra acima aparece aqui, com o motivo.'
/** A linha do corte (`truncada`): a API manda no máximo este tanto de alunos, os primeiros em ordem de nome. */
export const TEXTO_DO_CORTE_DA_ATENCAO = `A lista mostra os ${String(MAXIMO_DE_ALUNOS_NA_ATENCAO)} primeiros alunos em ordem de nome. Há mais alunos que precisam de atenção.`

/** O motivo escrito: "Abaixo da metade em EF07MA01: 3 de 8, em 2 atividades" ou "Não enviou: Prova de frações". */
export function textoDoMotivo(motivo: MotivoDeAtencao): string {
  switch (motivo.tipo) {
    case 'abaixo_da_metade':
      return `Abaixo da metade em ${motivo.habilidade.codigo}: ${String(motivo.acertos)} de ${String(motivo.total)}, em ${formatQuantity(motivo.atividades, 'atividade', 'atividades')}`
    case 'nao_enviou':
      return `Não enviou: ${motivo.titulo}`
  }
}

/**
 * O que a ficha do aluno diz (atencao-na-turma, 10.0; RF2): por que ele está em atenção, os acertos por habilidade, o que enviou e as
 * contestações dele, com a linha de onde vêm os números. Tudo fato do trabalho: sem média, colegas, Tutor, nota nem conclusão sobre o
 * aluno. A contestação é um fato à parte, sem texto que sugira consequência e sem virar motivo de atenção (regra 70, itens 2 e 7).
 */
export const textoDeAbrirAFicha = (nome: string): string => `Abrir a ficha de ${nome}`
export const tituloDaFicha = (nome: string): string => `Ficha de ${nome}`
export const TEXTO_DA_FICHA_QUE_CARREGA = 'Carregando a ficha…'
export const ORIGEM_DA_FICHA = 'Das correções aprovadas nas suas disciplinas nesta turma, neste ano letivo'
export const TITULO_DOS_MOTIVOS = 'Por que está em atenção'
export const TEXTO_SEM_MOTIVO = 'Nenhum motivo de atenção agora'
export const TITULO_POR_HABILIDADE = 'Por habilidade'
export const TEXTO_SEM_CORRECAO_NA_FICHA = 'Sem correção aprovada nas suas disciplinas'
export const TITULO_DAS_ENTREGAS = 'O que enviou'
export const TEXTO_SEM_ENTREGA = 'Nenhuma atividade das suas disciplinas desde então'
export const TITULO_DAS_CONTESTACOES = 'Contestações'
export const TEXTO_SEM_CONTESTACAO = 'Nenhuma contestação'
/** A linha do corte (`truncada`): a API não diz qual das listas passou do teto, e a frase diz os três. */
export const TEXTO_DO_CORTE_DA_FICHA = `A ficha mostra até ${String(MAXIMO_DE_HABILIDADES_NA_ATENCAO)} habilidades, as ${String(MAXIMO_DE_ATIVIDADES_NA_ATENCAO)} atividades mais recentes em cada lista e até ${String(MAXIMO_DE_CONTESTACOES_NA_FICHA)} contestações. Há mais além destes.`

export const textoDesde = (desde: string): string => `Atividades desde que entrou na turma, em ${formatDayAndMonth(desde)}.`

/** "Prova de frações, 12/11": a atividade e o dia em que foi aplicada. */
export const textoDaAtividade = (titulo: string, data: string): string => `${titulo}, ${formatDayAndMonth(data)}`

/** O espaço que não quebra a linha: a 360 px o "2 de 4" não se parte entre duas linhas. */
const ESPACO_FIXO = '\u00A0'

/** "Prova de frações, 12/11: 2 de 4". */
export function textoDoAcertoNaAtividade({ titulo, data, acertos, total }: { readonly titulo: string; readonly data: string; readonly acertos: number; readonly total: number }): string {
  return `${textoDaAtividade(titulo, data)}: ${[String(acertos), 'de', String(total)].join(ESPACO_FIXO)}`
}

/** A hora só aparece quando a API a tem: a prova no papel e a que o encerramento levou não têm hora do aluno, e a tela não inventa uma. */
function textoDoEnvio({ situacao, enviadaEm }: Pick<EntregaNaFicha, 'situacao' | 'enviadaEm'>): string {
  switch (situacao) {
    case 'enviou':
      return enviadaEm === null ? 'Enviou' : `Enviou em ${formatDayAndTime(enviadaEm)}`
    case 'nao_enviou':
      return 'Não enviou'
    case 'aberta':
      return 'Ainda aberta, sem envio'
  }
}

/** A correção que espera o professor diz que ainda não há resultado, e não só que há algo esperando. */
const TEXTO_DA_CORRECAO: Readonly<Record<CorrecaoDaEntregaNaFicha, string>> = {
  aprovada: 'Correção aprovada',
  esperando_voce: 'Sem resultado: a correção espera a sua aprovação',
}

/** "Enviou em 12/11, 10h05 · Correção aprovada". */
export function textoDaEntrega(entrega: Pick<EntregaNaFicha, 'situacao' | 'enviadaEm' | 'correcao'>): string {
  return [textoDoEnvio(entrega), ...(entrega.correcao === null ? [] : [TEXTO_DA_CORRECAO[entrega.correcao]])].join(' · ')
}

/** Como a contestação está, para o professor ler (a frase do aluno é outra, na área dele). */
const TEXTO_DA_SITUACAO_DA_CONTESTACAO: Readonly<Record<SituacaoDaContestacao, string>> = {
  aberta: 'Aberta, sem resposta',
  aceita_valendo: 'Aceita: o gabarito corrigido está valendo',
  aceita_esperando: 'Aceita: a nova correção ainda espera aprovação',
  aceita_corrigida_de_novo: 'Aceita, e o gabarito foi corrigido de novo depois',
  recusada: 'Recusada',
  recusada_e_corrigida: 'Recusada, e depois o gabarito passou a ser a alternativa marcada',
}

/** "Prova de frações, questão 2: acha que a certa é B". */
export function textoDaContestacaoNaFicha({ titulo, questao, alternativa }: Pick<ContestacaoNaFicha, 'titulo' | 'questao' | 'alternativa'>): string {
  return `${titulo}, questão ${String(questao)}: acha que a certa é ${letraDoGabarito(alternativa)}`
}

/** "Aceita: o gabarito corrigido está valendo · contestada em 12/11, respondida em 13/11". Sem resposta, só a data em que contestou. */
export function textoDoAndamentoDaContestacao({ situacao, criadaEm, decididaEm }: Pick<ContestacaoNaFicha, 'situacao' | 'criadaEm' | 'decididaEm'>): string {
  const resposta = decididaEm === null ? '' : `, respondida em ${formatDayAndMonth(decididaEm)}`
  return `${TEXTO_DA_SITUACAO_DA_CONTESTACAO[situacao]} · contestada em ${formatDayAndMonth(criadaEm)}${resposta}`
}
