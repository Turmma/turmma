/**
 * O que a escola lê como autor de um registro da auditoria (agentes, 3.0; Tech Spec, seção 5, "Suspensão", item 5; regra 20, item 10): a pessoa da escola continua sendo o id dela, e **o operador da equipe Turmma é sempre
 * "Turmma"**, nunca o apelido. O apelido é dado pessoal do operador (`docs/lgpd.md`) e fica na Operação (`suspensao_pela_turmma.suspensa_por` e `auditoria.autor_operador`); a escola precisa saber que foi a Turmma, e não quem.
 *
 * Toda leitura da auditoria **pela escola** passa por aqui: o `AuditoriaRepository.listDaEscola` já devolve o registro por esta função, e o dossiê de conformidade da F12 (D61) a usa em cada leitura (`TODO.md`).
 */
export const AUTOR_DA_TURMMA = 'Turmma'

/** O autor como a auditoria o guarda: a pessoa da escola, ou o apelido do operador, um dos dois. */
export interface AutorDoRegistro {
  readonly autorUsuarioId: string | null
  readonly autorOperador: string | null
}

/** O autor como a escola o lê: o operador, quando há, é só "Turmma". */
export interface AutorParaAEscola {
  readonly autorUsuarioId: string | null
  readonly autorOperador: typeof AUTOR_DA_TURMMA | null
}

export function autorParaAEscola(autor: AutorDoRegistro): AutorParaAEscola {
  return { autorUsuarioId: autor.autorUsuarioId, autorOperador: autor.autorOperador === null ? null : AUTOR_DA_TURMMA }
}
