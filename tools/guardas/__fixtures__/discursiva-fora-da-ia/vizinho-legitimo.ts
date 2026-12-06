import { correcaoDiscursivaSchema, type RespostaDiscursivaSalvaResponse } from '@educa/shared'

// A tabela `resposta_discursiva` guarda o texto; aqui só o contrato e uma propriedade com o mesmo nome de uma coluna.
export const lido = (corpo: unknown): { correcaoDiscursiva: unknown; salva: RespostaDiscursivaSalvaResponse | null } => ({ correcaoDiscursiva: correcaoDiscursivaSchema.parse(corpo), salva: null })
