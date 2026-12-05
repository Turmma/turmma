import { MAXIMO_DE_ALUNOS_NA_ATENCAO, MINIMO_DE_ATIVIDADES_NA_HABILIDADE, MINIMO_DE_QUESTOES_NA_HABILIDADE, type MotivoDeAtencao } from '@educa/shared'
import { formatQuantity } from '../../../format'

/**
 * O que a seção "Precisam de atenção" da aba Alunos diz (atencao-na-turma, 9.0; RF1; D88): a regra, escrita para a professora saber
 * por que um nome está ali, e cada motivo como fato do trabalho (acerto e entrega). Nenhum texto fala de nota, média ou posição, nem
 * conclui sobre o aluno (regra 70, itens 2 e 7).
 */
export const TITULO_DA_ATENCAO = 'Precisam de atenção'
export const REGRA_DA_ATENCAO = `Quem acertou menos da metade numa habilidade, em ao menos ${String(MINIMO_DE_ATIVIDADES_NA_HABILIDADE)} atividades e ${String(MINIMO_DE_QUESTOES_NA_HABILIDADE)} questões dela, ou não enviou uma atividade que já encerrou. Das correções aprovadas nas suas disciplinas.`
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
