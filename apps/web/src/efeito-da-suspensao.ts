import type { ChaveDeFuncao } from '@educa/shared'

/**
 * O que a confirmação de suspender uma função diz que acontece (D60): o texto que a coordenação lê em Agentes e a Operação lê em Funções (agentes, 12.0)
 * é o mesmo. Mora aqui, fora das áreas, porque a Operação importar de `areas/coordenacao/` levaria o módulo da escola para dentro do pedaço da operação
 * (`apps/web/chunk-names.test.ts`, `telasImportadasDeFora`). `textos-da-governanca.ts` o reexporta para quem já o lia de lá.
 */

/** O que vale para toda suspensão (decisão 14 do MVP; D60): recusa pedido novo e não apaga nada. */
const O_RESTO_CONTINUA_E_NADA_SE_APAGA = 'As outras funções continuam. O que ela já produziu não é apagado'

const EFEITO_COMUM_DA_SUSPENSAO = `${O_RESTO_CONTINUA_E_NADA_SE_APAGA}, e o que está esperando o professor continua podendo ser aprovado ou rejeitado por ele.`

/** A exceção da decisão 14: a correção que espera o professor não se aprova com a função suspensa (AIA da correção, 1.7 e 6.5). */
const EFEITO_DA_SUSPENSAO_NO_LOTE = `${O_RESTO_CONTINUA_E_NADA_SE_APAGA}, e o que já foi aprovado continua valendo. A correção que está esperando o professor não pode ser aprovada enquanto durar a suspensão: só rejeitada.`

/**
 * A mesma exceção na adaptação (agentes, RF14 e RF15; AIA da adaptação, 1.7): a versão adaptada que espera o professor **só se rejeita**, a aprovada antes segue valendo, e **a obrigação de adaptar
 * continua sendo da escola**: suspender a função devolve o trabalho ao professor, não dispensa a adaptação.
 */
const EFEITO_DA_SUSPENSAO_NA_ADAPTACAO = `${O_RESTO_CONTINUA_E_NADA_SE_APAGA}, e a versão adaptada que já foi aprovada continua valendo. A versão adaptada que está esperando o professor não pode ser aprovada enquanto durar a suspensão: só rejeitada. A obrigação de adaptar continua sendo da escola: suspender a função devolve o trabalho ao professor, não dispensa a adaptação.`

/**
 * O que a confirmação de suspender diz que acontece, **por função**: cada uma para de um jeito, e duas coisas nunca param
 * (o encaminhamento de assunto delicado do Tutor e o aviso de que um aluno precisa de um adulto; D36).
 */
export const EFEITO_DA_SUSPENSAO: Readonly<Record<ChaveDeFuncao, string>> = {
  conversa_e_ferramentas: `O Assistente deixa de responder pedido novo dos professores e as ferramentas deixam de gerar. ${EFEITO_COMUM_DA_SUSPENSAO}`,
  correcao_de_objetiva: `A atividade objetiva que o professor encerrar fica sem correção até a função voltar; as respostas dos alunos ficam guardadas, e encerrar de novo depois corrige. ${EFEITO_DA_SUSPENSAO_NO_LOTE}`,
  adaptacao: `O professor deixa de conseguir pedir versão adaptada nova. ${EFEITO_DA_SUSPENSAO_NA_ADAPTACAO}`,
  classificacao_do_material: `O material novo deixa de ser classificado pela BNCC à noite e o pedido de classificar de novo é recusado. A geração de atividades e a cobertura do currículo passam a valer só pelas habilidades que a coordenação corrigiu. ${EFEITO_COMUM_DA_SUSPENSAO}`,
  tutor_com_o_aluno: `O Tutor deixa de responder dúvida nova dos alunos. Quem escrever sobre um assunto pessoal delicado continua recebendo a mensagem de encaminhamento, e o professor continua sendo avisado. ${EFEITO_COMUM_DA_SUSPENSAO}`,
  sinais_para_o_professor: `Param os avisos de aprendizagem (quem travou, quem pediu a resposta pronta, a dúvida repetida). O aviso de que um aluno precisa de um adulto continua chegando ao professor, e o uso do Tutor por turma continua visível a ele. ${EFEITO_COMUM_DA_SUSPENSAO}`,
  resumo_e_alerta: `O Analista deixa de gerar resumo novo; o último gerado continua na tela. ${EFEITO_COMUM_DA_SUSPENSAO}`,
}
