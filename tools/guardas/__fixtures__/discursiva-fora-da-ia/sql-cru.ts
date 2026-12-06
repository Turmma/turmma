export const consulta = (alunoId: string): string => `select texto from resposta_discursiva where aluno_id = '${alunoId}'`
