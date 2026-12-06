import { respostaDiscursiva } from '@educa/core'

export const textos = (banco: { select: () => { from: (tabela: unknown) => unknown } }): unknown => banco.select().from(respostaDiscursiva)
